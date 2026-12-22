import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import {
  DEFAULT_SCHOOL_VLSM,
  SCOPE_LABELS,
  formatIp,
  maskFromPrefix,
  parseIp,
  prefixFromMask,
  split,
  subnet,
  type IpQuestionLevel,
  type VlsmRow,
} from './ip-math';
import { IpBitStrip } from './IpBitStrip';
import { IpIpv6PortsPanel } from './IpIpv6PortsPanel';
import { IpPracticePanel } from './IpPracticePanel';
import { IpVlsmPanel } from './IpVlsmPanel';

type TabId = 'calc' | 'vlsm' | 'ipv6' | 'practice';

interface StoredIpState {
  ip: string;
  prefix: number;
  splitCount: number;
  vlsmNetwork: string;
  vlsmPrefix: number;
  vlsmRows: VlsmRow[];
  seed: number;
  level: IpQuestionLevel;
  solved: number;
  attempted: number;
}

const INITIAL_STATE: StoredIpState = {
  ip: '192.168.10.45',
  prefix: 24,
  splitCount: 4,
  vlsmNetwork: DEFAULT_SCHOOL_VLSM.network,
  vlsmPrefix: DEFAULT_SCHOOL_VLSM.prefix,
  vlsmRows: DEFAULT_SCHOOL_VLSM.rows,
  seed: 1,
  level: 1,
  solved: 0,
  attempted: 0,
};

function parseStoredState(raw: unknown): StoredIpState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.ip !== 'string' || parseIp(r.ip) === null) return null;
  if (typeof r.prefix !== 'number' || !Number.isInteger(r.prefix) || r.prefix < 0 || r.prefix > 32) return null;
  const splitCount = typeof r.splitCount === 'number' && [2, 4, 8, 16].includes(r.splitCount) ? r.splitCount : 4;
  const vlsmNetwork = typeof r.vlsmNetwork === 'string' && parseIp(r.vlsmNetwork) !== null ? r.vlsmNetwork : DEFAULT_SCHOOL_VLSM.network;
  const vlsmPrefix = typeof r.vlsmPrefix === 'number' && Number.isInteger(r.vlsmPrefix) && r.vlsmPrefix >= 8 && r.vlsmPrefix <= 30 ? r.vlsmPrefix : 24;
  const vlsmRows = Array.isArray(r.vlsmRows) && r.vlsmRows.length > 0
    ? r.vlsmRows.filter((x): x is VlsmRow => Boolean(x && typeof x === 'object' && typeof (x as VlsmRow).id === 'string' && typeof (x as VlsmRow).name === 'string' && typeof (x as VlsmRow).hosts === 'number' && (x as VlsmRow).hosts >= 1))
    : DEFAULT_SCHOOL_VLSM.rows;
  const seed = typeof r.seed === 'number' && Number.isInteger(r.seed) && r.seed >= 1 ? r.seed : 1;
  const level: IpQuestionLevel = r.level === 2 || r.level === 3 ? r.level : 1;
  const solved = typeof r.solved === 'number' && r.solved >= 0 ? r.solved : 0;
  const attempted = typeof r.attempted === 'number' && r.attempted >= 0 ? r.attempted : 0;
  return {
    ip: r.ip,
    prefix: r.prefix,
    splitCount,
    vlsmNetwork,
    vlsmPrefix,
    vlsmRows: vlsmRows.length > 0 ? vlsmRows : DEFAULT_SCHOOL_VLSM.rows,
    seed,
    level,
    solved,
    attempted,
  };
}

const IP_PRESETS = [
  { label: 'شبكة منزلية /24', ip: '192.168.1.15', prefix: 24 },
  { label: 'مختبر /26', ip: '10.0.5.70', prefix: 26 },
  { label: 'مؤسسة /20', ip: '172.16.24.10', prefix: 20 },
  { label: 'ربط موجّهين /30', ip: '192.168.100.1', prefix: 30 },
  { label: 'نقطة لنقطة /31', ip: '10.1.1.0', prefix: 31 },
  { label: 'مضيف مفرد /32', ip: '192.168.1.50', prefix: 32 },
];

const IpLab: React.FC = () => {
  const [state, setState] = useStored<StoredIpState>('ip', INITIAL_STATE, parseStoredState);
  const [tab, setTab] = useState<TabId>('calc');
  const [ipDraft, setIpDraft] = useState(state.ip);
  const [maskDraft, setMaskDraft] = useState(() => formatIp(maskFromPrefix(state.prefix)));
  const [confirmReset, setConfirmReset] = useState(false);

  const ipParsed = parseIp(ipDraft);
  const effectiveIp = ipParsed !== null ? ipDraft : state.ip;
  const effectiveIpNum = parseIp(effectiveIp)!;
  const maskError = prefixFromMask(maskDraft) === null;

  const info = useMemo(() => subnet(effectiveIp, state.prefix), [effectiveIp, state.prefix]);
  const subnets = useMemo(() => split(info.network, state.prefix, state.splitCount), [info.network, state.prefix, state.splitCount]);

  const applyIp = (next: string) => {
    setIpDraft(next);
    if (parseIp(next) !== null) {
      setState((prev) => ({ ...prev, ip: next }));
    }
  };

  const applyPrefix = (next: number) => {
    const clamped = Math.max(0, Math.min(32, Math.round(next)));
    setMaskDraft(formatIp(maskFromPrefix(clamped)));
    setState((prev) => ({ ...prev, prefix: clamped }));
  };

  const applyMaskText = (text: string) => {
    setMaskDraft(text);
    const p = prefixFromMask(text);
    if (p !== null) {
      setState((prev) => ({ ...prev, prefix: p }));
    }
  };

  const handleReset = () => {
    setState(INITIAL_STATE);
    setIpDraft(INITIAL_STATE.ip);
    setMaskDraft(formatIp(maskFromPrefix(INITIAL_STATE.prefix)));
    setConfirmReset(false);
  };

  return (
    <div className="space-y-4">
      {/* Top mode switcher + in-page reset confirmation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="اختر القسم"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'calc', label: 'حاسبة IP والبتّات' },
            { id: 'vlsm', label: 'مخطط VLSM' },
            { id: 'ipv6', label: 'IPv6 والمنافذ' },
            { id: 'practice', label: 'التدريب' },
          ]}
        />

        {confirmReset ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs">
            <span className="font-bold text-destructive">هل تريد إعادة تعيين جميع المدخلات والنتائج؟</span>
            <Button type="button" size="sm" variant="destructive" onClick={handleReset}>
              نعم، ابدأ من جديد
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
              إلغاء
            </Button>
          </div>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={() => setConfirmReset(true)} className="gap-1.5">
            <RotateCcw className="h-4 w-4" />
            ابدأ من جديد
          </Button>
        )}
      </div>

      {tab === 'calc' && (
        <LabLayout
          controls={
            <>
              <LabPanel title="إدخال العنوان والقناع">
                <div className="space-y-3">
                  <div>
                    <label htmlFor="ip-addr" className="mb-1 block text-xs font-bold text-foreground">
                      عنوان IPv4 (IP Address)
                    </label>
                    <input
                      id="ip-addr"
                      type="text"
                      dir="ltr"
                      value={ipDraft}
                      onChange={(e) => applyIp(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    {ipParsed === null && (
                      <p className="mt-1 text-xs font-bold text-destructive" role="alert">
                        أدخل 4 أرقام بين 0 و255 مفصولة بنقطة ودون أصفار بادئة أو مسافات.
                      </p>
                    )}
                  </div>

                  <LabSlider
                    label="طول البادئة (Prefix)"
                    value={state.prefix}
                    min={0}
                    max={32}
                    step={1}
                    unit="بت"
                    onChange={applyPrefix}
                    format={(v) => `/${v}`}
                  />

                  <div>
                    <label htmlFor="ip-mask" className="mb-1 block text-xs font-bold text-foreground">
                      قناع الشبكة (Subnet Mask)
                    </label>
                    <input
                      id="ip-mask"
                      type="text"
                      dir="ltr"
                      value={maskDraft}
                      onChange={(e) => applyMaskText(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    {maskError && (
                      <p className="mt-1 text-xs font-bold text-destructive" role="alert">
                        قناع غير صالح: يجب أن تكون بتّات الواحد متصلة من اليسار تليها أصفار.
                      </p>
                    )}
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="أمثلة سريعة">
                <div className="flex flex-wrap gap-1.5">
                  {IP_PRESETS.map((p) => (
                    <Button
                      key={p.label}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        applyIp(p.ip);
                        applyPrefix(p.prefix);
                      }}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </LabPanel>

              <LabPanel title="تفاصيل إضافية">
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <dt className="text-muted-foreground">أول مضيف صالح</dt>
                    <dd className="mt-0.5 font-mono font-black text-foreground" dir="ltr">{info.first}</dd>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <dt className="text-muted-foreground">آخر مضيف صالح</dt>
                    <dd className="mt-0.5 font-mono font-black text-foreground" dir="ltr">{info.last}</dd>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <dt className="text-muted-foreground">القناع المعكوس (Wildcard)</dt>
                    <dd className="mt-0.5 font-mono font-bold text-muted-foreground" dir="ltr">{info.wildcard}</dd>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <dt className="text-muted-foreground">الفئة والنطاق</dt>
                    <dd className="mt-0.5 font-bold text-foreground">
                      الفئة <span dir="ltr" className="font-mono">{info.class}</span> · {SCOPE_LABELS[info.scope]}
                    </dd>
                  </div>
                </dl>
              </LabPanel>
            </>
          }
          stage={
            <div className="space-y-5 p-4 sm:p-5">
              <IpBitStrip
                ipNum={effectiveIpNum}
                prefix={state.prefix}
                onPrefixChange={applyPrefix}
                onIpChange={applyIp}
              />

              {/* Equal Subnets Split Table */}
              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-black text-foreground">
                    تقسيم الشبكة إلى شبكات فرعية متساوية (Equal Subnets)
                  </div>
                  <LabChoice
                    label="عدد الشبكات الفرعية"
                    value={String(state.splitCount) as '2' | '4' | '8' | '16'}
                    onChange={(v) => setState((prev) => ({ ...prev, splitCount: Number(v) }))}
                    options={[
                      { id: '2', label: 'شبكتان (2)' },
                      { id: '4', label: '4 شبكات' },
                      { id: '8', label: '8 شبكات' },
                      { id: '16', label: '16 شبكة' },
                    ]}
                  />
                </div>

                {subnets.length === 0 ? (
                  <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs font-bold text-warning">
                    لا يمكن تقسيم البادئة /{state.prefix} إلى {state.splitCount} شبكات فرعية لأن البادئة الجديدة تتجاوز /32.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-right text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-1.5 pe-2 font-black">#</th>
                          <th className="py-1.5 px-2 font-black">عنوان الشبكة</th>
                          <th className="py-1.5 px-2 font-black">أول مضيف</th>
                          <th className="py-1.5 px-2 font-black">آخر مضيف</th>
                          <th className="py-1.5 px-2 font-black">عنوان البث</th>
                          <th className="py-1.5 ps-2 font-black">المضيفون</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subnets.map((sub) => (
                          <tr key={sub.index} className="border-b border-border/50">
                            <td className="py-1.5 pe-2 font-mono text-muted-foreground" dir="ltr">{sub.index}</td>
                            <td className="py-1.5 px-2 font-mono font-bold text-primary" dir="ltr">{sub.network}/{sub.prefix}</td>
                            <td className="py-1.5 px-2 font-mono" dir="ltr">{sub.first}</td>
                            <td className="py-1.5 px-2 font-mono" dir="ltr">{sub.last}</td>
                            <td className="py-1.5 px-2 font-mono text-muted-foreground" dir="ltr">{sub.broadcast}</td>
                            <td className="py-1.5 ps-2 font-mono font-bold text-success" dir="ltr">{sub.hosts}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          }
          footer={
            <>
              <LabReadouts
                items={[
                  { label: 'عنوان الشبكة', value: `${info.network}/${state.prefix}`, tone: 'primary' },
                  { label: 'عنوان البث', value: info.broadcast, tone: 'gold' },
                  { label: 'المضيفون الصالحون', value: info.hosts.toLocaleString('en-US'), tone: 'success' },
                  { label: 'إجمالي العناوين', value: info.total.toLocaleString('en-US'), tone: 'warning' },
                ]}
              />
              <LabLaw
                title="قواعد حساب الشبكات الفرعية"
                formulas={[
                  'Network = IP AND Mask',
                  'Broadcast = Network OR Wildcard',
                  'Hosts = 2^(32 − prefix) − 2   (prefix ≤ 30)',
                ]}
                note="في البادئة /31 (روابط نقطة إلى نقطة وفق RFC 3021) يوجد مضيفان صالحان، وفي /32 يوجد عنوان لمضيف واحد فقط."
              />
            </>
          }
        />
      )}

      {tab === 'vlsm' && (
        <IpVlsmPanel
          network={state.vlsmNetwork}
          prefix={state.vlsmPrefix}
          rows={state.vlsmRows}
          onNetworkChange={(v) => setState((prev) => ({ ...prev, vlsmNetwork: v }))}
          onPrefixChange={(v) => setState((prev) => ({ ...prev, vlsmPrefix: v }))}
          onRowsChange={(rows) => setState((prev) => ({ ...prev, vlsmRows: rows }))}
        />
      )}

      {tab === 'ipv6' && <IpIpv6PortsPanel />}

      {tab === 'practice' && (
        <IpPracticePanel
          seed={state.seed}
          level={state.level}
          solved={state.solved}
          attempted={state.attempted}
          onNextSeed={() => setState((prev) => ({ ...prev, seed: prev.seed + 1 }))}
          onLevelChange={(level) => setState((prev) => ({ ...prev, level }))}
          onRecordResult={(correct) =>
            setState((prev) => ({
              ...prev,
              attempted: prev.attempted + 1,
              solved: prev.solved + (correct ? 1 : 0),
            }))
          }
        />
      )}
    </div>
  );
};

export default IpLab;
