import React, { useMemo, useRef, useState } from 'react';
import { Power, RotateCcw, Scissors } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import {
  TOPOLOGY_META,
  costOf,
  measureConnectivity,
  topology,
  type Network,
  type TopologyKind,
} from './network-sim';
import { NetworkStageSvg } from './NetworkStageSvg';

export const NetworkTopologyPanel: React.FC = () => {
  const [kind, setKind] = useState<TopologyKind>('star');
  const [deviceCount, setDeviceCount] = useState(5);
  const [brokenLinkIds, setBrokenLinkIds] = useState<string[]>([]);
  const [offDeviceIds, setOffDeviceIds] = useState<string[]>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const baseNet = useMemo(() => topology(kind, deviceCount), [kind, deviceCount]);

  const activeNet: Network = useMemo(
    () => ({
      devices: baseNet.devices.map((d) => (offDeviceIds.includes(d.id) ? { ...d, on: false } : d)),
      links: baseNet.links.map((l) => (brokenLinkIds.includes(l.id) ? { ...l, up: false } : l)),
    }),
    [baseNet, brokenLinkIds, offDeviceIds],
  );

  const stats = useMemo(() => measureConnectivity(activeNet), [activeNet]);
  const cost = useMemo(() => costOf(activeNet), [activeNet]);

  const clearFaults = () => {
    setBrokenLinkIds([]);
    setOffDeviceIds([]);
  };

  const changeKind = (next: TopologyKind) => {
    setKind(next);
    clearFaults();
  };

  const changeCount = (n: number) => {
    setDeviceCount(n);
    clearFaults();
  };

  const breakOneLink = () => {
    const firstUp = activeNet.links.find((l) => l.up);
    if (firstUp) setBrokenLinkIds((prev) => [...prev, firstUp.id]);
  };

  const turnOffOneDevice = () => {
    // Prefer turning off a central switch if one exists to demonstrate SPOF, else first powered-on device
    const target = activeNet.devices.find((d) => d.kind === 'switch' && d.on) ?? activeNet.devices.find((d) => d.on);
    if (target) setOffDeviceIds((prev) => [...prev, target.id]);
  };

  const toggleLink = (id: string) => {
    setBrokenLinkIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleDevice = (id: string) => {
    setOffDeviceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const comparisonRows = useMemo(
    () =>
      TOPOLOGY_META.map((meta) => {
        const sample = topology(meta.id, deviceCount);
        const c = costOf(sample);
        return { meta, links: sample.links.length, ports: c.ports };
      }),
    [deviceCount],
  );

  const meshLinksFormula = (deviceCount * (deviceCount - 1)) / 2;

  return (
    <div className="space-y-4">
      <LabPanel title="مقارنة الطوبولوجيات واختبار الأعطال (Topology Comparison)">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_260px]">
          <div className="space-y-3">
            <LabChoice
              label="اختر نوع الطوبولوجيا"
              value={kind}
              onChange={changeKind}
              options={TOPOLOGY_META.map((m) => ({ id: m.id, label: `${m.name} (${m.english})` }))}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={breakOneLink} className="gap-1.5">
                <Scissors className="h-4 w-4" />
                اقطع رابطا واحدا
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={turnOffOneDevice} className="gap-1.5">
                <Power className="h-4 w-4" />
                أطفئ جهازا واحدا
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={clearFaults} className="gap-1.5">
                <RotateCcw className="h-4 w-4" />
                أعد تشغيل الكل
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              انقر مباشرة على أي رابط لقطعه أو على أي جهاز لإطفائه، وراقب كم جهازا يبقى متصلا.
            </p>
          </div>

          <LabSlider
            label="عدد الأجهزة الطرفية (n)"
            value={deviceCount}
            min={3}
            max={8}
            step={1}
            unit="جهاز"
            onChange={changeCount}
          />
        </div>
      </LabPanel>

      <LabReadouts
        items={[
          { label: 'أكبر مجموعة متصلة', value: `${stats.largestGroup} / ${stats.totalHosts}`, tone: stats.largestGroup === stats.totalHosts ? 'success' : 'destructive' },
          { label: 'الأزواج المتصلة', value: `${stats.connectedPairs} / ${stats.totalPairs}`, tone: stats.connectedPairs === stats.totalPairs ? 'primary' : 'warning' },
          { label: 'عدد الروابط', value: String(activeNet.links.length), unit: 'رابط', tone: 'gold' },
          { label: 'المنافذ المستخدمة', value: String(cost.ports), unit: 'منفذ', tone: 'primary' },
        ]}
      />

      <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-inner">
        <NetworkStageSvg
          svgRef={svgRef}
          net={activeNet}
          selectedDeviceId={null}
          selectedLinkId={null}
          connectFromId={null}
          pingResult={null}
          pingRunId={0}
          interactiveMode="cut"
          onSelectDevice={toggleDevice}
          onSelectLink={toggleLink}
          onMoveDevice={() => {}}
        />
      </div>

      <LabLaw
        title="معادلة الروابط في الشبكة الكاملة (Full Mesh)"
        formulas={[`Links = n(n − 1) / 2`, `عند n = ${deviceCount}  →  ${deviceCount} × ${deviceCount - 1} / 2 = ${meshLinksFormula} رابطا`]}
        note="قارن كيف يرتفع عدد الروابط في الطوبولوجيا الشبكية الكاملة بسرعة كبيرة مقابل النجمي (n) والخطي (n − 1) عند زيادة عدد الأجهزة."
      />

      <LabPanel title={`جدول المقارنة عند ${deviceCount} أجهزة`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pe-2 font-black">الطوبولوجيا</th>
                <th className="py-2 px-2 font-black">القاعدة</th>
                <th className="py-2 px-2 font-black">الروابط (n={deviceCount})</th>
                <th className="py-2 px-2 font-black">المزايا</th>
                <th className="py-2 ps-2 font-black">العيوب</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map(({ meta, links }) => (
                <tr key={meta.id} className={meta.id === kind ? 'border-b border-border/60 bg-primary/5' : 'border-b border-border/60'}>
                  <td className="py-2.5 pe-2 font-black text-foreground">
                    {meta.name} <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">({meta.english})</span>
                  </td>
                  <td className="py-2.5 px-2 font-mono font-bold text-primary" dir="ltr">{meta.linkFormula}</td>
                  <td className="py-2.5 px-2 font-mono font-bold" dir="ltr">{links}</td>
                  <td className="py-2.5 px-2 text-muted-foreground">{meta.advantages}</td>
                  <td className="py-2.5 ps-2 text-muted-foreground">{meta.drawbacks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LabPanel>
    </div>
  );
};
