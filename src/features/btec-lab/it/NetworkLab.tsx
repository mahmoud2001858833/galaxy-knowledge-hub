import React, { useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, token } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { svgToPng } from '../shared/download';
import { useStored } from '../shared/useStored';
import { NETWORK_MISSIONS, type NetworkMission } from './network-missions';
import {
  DEVICE_LABELS,
  assignDhcp,
  audit,
  costOf,
  isHostKind,
  ping,
  type Device,
  type DeviceKind,
  type LinkMedium,
  type Network,
  type PingResult,
} from './network-sim';
import { NetworkInspector } from './NetworkInspector';
import { NetworkMissionsBar } from './NetworkMissionsBar';
import { NetworkPalettePanel } from './NetworkPalettePanel';
import { NetworkPingAuditPanel } from './NetworkPingAuditPanel';
import { NetworkStageSvg, STAGE_H, STAGE_W } from './NetworkStageSvg';
import { NetworkTopologyPanel } from './NetworkTopologyPanel';

type LabMode = 'sandbox' | 'missions' | 'topology';
type StageTool = 'select' | 'connect' | 'cut';

interface StoredNetworkState {
  net: Network;
  completedMissions: string[];
}

const STARTER_NETWORK: Network = {
  devices: [
    { id: 'pc1', kind: 'pc', name: 'حاسوب 1', x: 115, y: 145, ip: '192.168.1.10', mask: '255.255.255.0', gateway: '192.168.1.1', on: true },
    { id: 'lap1', kind: 'laptop', name: 'محمول 1', x: 115, y: 295, ip: '192.168.1.11', mask: '255.255.255.0', gateway: '192.168.1.1', on: true },
    { id: 'sw1', kind: 'switch', name: 'مبدّل المختبر', x: 265, y: 220, on: true },
    {
      id: 'r1',
      kind: 'router',
      name: 'الموجّه',
      x: 420,
      y: 220,
      on: true,
      interfaces: [
        { ip: '192.168.1.1', mask: '255.255.255.0' },
        { ip: '192.168.2.1', mask: '255.255.255.0' },
      ],
    },
    { id: 'srv1', kind: 'server', name: 'خادم الويب', x: 615, y: 220, ip: '192.168.2.10', mask: '255.255.255.0', gateway: '192.168.2.1', services: ['web', 'dns'], on: true },
  ],
  links: [
    { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
    { id: 'l2', a: 'lap1', b: 'sw1', medium: 'copper', up: true },
    { id: 'l3', a: 'sw1', b: 'r1', medium: 'fibre', up: true },
    { id: 'l4', a: 'r1', b: 'srv1', medium: 'copper', up: true },
  ],
};

function cloneNetwork(net: Network): Network {
  return {
    devices: net.devices.map((d) => ({
      ...d,
      interfaces: d.interfaces ? d.interfaces.map((i) => ({ ...i })) : undefined,
      services: d.services ? [...d.services] : undefined,
      rules: d.rules ? d.rules.map((r) => ({ ...r })) : undefined,
    })),
    links: net.links.map((l) => ({ ...l })),
  };
}

function parseStoredNetwork(raw: unknown): StoredNetworkState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!r.net || typeof r.net !== 'object') return null;
  const net = r.net as Record<string, unknown>;
  if (!Array.isArray(net.devices) || !Array.isArray(net.links)) return null;
  const completedMissions = Array.isArray(r.completedMissions)
    ? r.completedMissions.filter((x): x is string => typeof x === 'string')
    : [];
  return {
    net: { devices: net.devices as Device[], links: net.links as Network['links'] },
    completedMissions,
  };
}

const NetworkLab: React.FC = () => {
  const practice = useToolPractice();
  const [stored, setStored] = useStored<StoredNetworkState>(
    'network',
    { net: STARTER_NETWORK, completedMissions: [] },
    parseStoredNetwork,
  );
  const [mode, setMode] = useState<LabMode>('sandbox');
  const [missionSubMode, setMissionSubMode] = useState<'mission' | 'troubleshoot'>('mission');
  const [activeMission, setActiveMission] = useState<NetworkMission>(NETWORK_MISSIONS[0]);
  const [missionNet, setMissionNet] = useState<Network>(() => cloneNetwork(NETWORK_MISSIONS[0].initial));
  const [missionHintShown, setMissionHintShown] = useState(false);
  const [missionFeedback, setMissionFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const [tool, setTool] = useState<StageTool>('select');
  const [medium, setMedium] = useState<LinkMedium>('copper');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>('pc1');
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);

  const [pingFromId, setPingFromId] = useState<string>('pc1');
  const [pingToIp, setPingToIp] = useState<string>('192.168.2.10');
  const [pingResult, setPingResult] = useState<PingResult | null>(null);
  const [pingRunId, setPingRunId] = useState(0);
  const [statusNotice, setStatusNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const currentNet = mode === 'missions' ? missionNet : stored.net;
  const setCurrentNet = (updater: (prev: Network) => Network) => {
    if (mode === 'missions') {
      setMissionNet((prev) => updater(prev));
    } else {
      setStored((prev) => ({ ...prev, net: updater(prev.net) }));
    }
  };

  const deviceNameById = useMemo(
    () => new Map(currentNet.devices.map((d) => [d.id, d.name])),
    [currentNet.devices],
  );
  const auditIssues = useMemo(() => audit(currentNet), [currentNet]);
  const cost = useMemo(() => costOf(currentNet), [currentNet]);

  const selectableHosts = useMemo(
    () => currentNet.devices.filter((d) => isHostKind(d.kind) || Boolean(d.ip)),
    [currentNet.devices],
  );
  const knownTargetIps = useMemo(() => {
    const out: { label: string; ip: string }[] = [];
    for (const d of currentNet.devices) {
      if (d.ip) out.push({ label: `${d.name} (${d.ip})`, ip: d.ip });
      if (d.interfaces) {
        for (const ifc of d.interfaces) {
          out.push({ label: `${d.name} (${ifc.ip})`, ip: ifc.ip });
        }
      }
    }
    return out;
  }, [currentNet.devices]);

  const effectivePingFrom = currentNet.devices.some((d) => d.id === pingFromId)
    ? pingFromId
    : selectableHosts[0]?.id ?? currentNet.devices[0]?.id ?? '';

  const selectedDevice = currentNet.devices.find((d) => d.id === selectedDeviceId) ?? null;
  const selectedLink = currentNet.links.find((l) => l.id === selectedLinkId) ?? null;

  const addDeviceAt = (kind: DeviceKind, x?: number, y?: number) => {
    setCurrentNet((prev) => {
      const sameKindCount = prev.devices.filter((d) => d.kind === kind).length + 1;
      let idNum = prev.devices.length + 1;
      while (prev.devices.some((d) => d.id === `${kind}${idNum}`)) idNum += 1;
      const id = `${kind}${idNum}`;
      const px = x ?? 120 + ((prev.devices.length * 87) % (STAGE_W - 220));
      const py = y ?? 95 + ((prev.devices.length * 63) % (STAGE_H - 170));

      const base: Device = {
        id,
        kind,
        name: `${DEVICE_LABELS[kind].ar} ${sameKindCount}`,
        x: Math.round(px),
        y: Math.round(py),
        on: true,
      };
      if (isHostKind(kind)) {
        base.ip = `192.168.1.${20 + idNum}`;
        base.mask = '255.255.255.0';
        base.gateway = '192.168.1.1';
        if (kind === 'server') base.services = ['web'];
      } else if (kind === 'router' || kind === 'cloud') {
        base.interfaces = [
          { ip: '192.168.1.1', mask: '255.255.255.0' },
          { ip: '192.168.2.1', mask: '255.255.255.0' },
        ];
      } else if (kind === 'ap') {
        base.wifiEncrypted = true;
      } else if (kind === 'firewall') {
        base.rules = [];
      }
      setSelectedDeviceId(id);
      setSelectedLinkId(null);
      return { ...prev, devices: [...prev.devices, base] };
    });
  };

  const handleSelectDevice = (id: string) => {
    if (tool === 'connect') {
      if (!connectFromId) {
        setConnectFromId(id);
        setSelectedDeviceId(id);
        setSelectedLinkId(null);
        return;
      }
      if (connectFromId === id) {
        setConnectFromId(null);
        return;
      }
      setCurrentNet((prev) => {
        const exists = prev.links.some((l) => (l.a === connectFromId && l.b === id) || (l.a === id && l.b === connectFromId));
        if (exists) return prev;
        let li = prev.links.length + 1;
        while (prev.links.some((l) => l.id === `l-${li}`)) li += 1;
        return {
          ...prev,
          links: [...prev.links, { id: `l-${li}`, a: connectFromId, b: id, medium, up: true }],
        };
      });
      setConnectFromId(null);
      return;
    }

    if (tool === 'cut') {
      setCurrentNet((prev) => ({
        ...prev,
        devices: prev.devices.map((d) => (d.id === id ? { ...d, on: !d.on } : d)),
      }));
      setSelectedDeviceId(id);
      setSelectedLinkId(null);
      return;
    }

    setSelectedDeviceId(id);
    setSelectedLinkId(null);
  };

  const handleSelectLink = (id: string) => {
    if (tool === 'cut') {
      setCurrentNet((prev) => ({
        ...prev,
        links: prev.links.map((l) => (l.id === id ? { ...l, up: !l.up } : l)),
      }));
    }
    setSelectedLinkId(id);
    setSelectedDeviceId(null);
  };

  const handleRunPing = () => {
    if (!effectivePingFrom || !pingToIp.trim()) return;
    const res = ping(currentNet, effectivePingFrom, pingToIp.trim());
    setPingResult(res);
    setPingRunId((n) => n + 1);
  };

  const handleRunDhcp = (serverId: string) => {
    const res = assignDhcp(currentNet, serverId);
    setCurrentNet(() => res.net);
    setStatusNotice(res.message);
  };

  const loadMission = (m: NetworkMission) => {
    setActiveMission(m);
    setMissionNet(cloneNetwork(m.initial));
    setMissionHintShown(false);
    setMissionFeedback(null);
    setPingResult(null);
    setConnectFromId(null);
    const firstHost = m.initial.devices.find((d) => isHostKind(d.kind));
    setSelectedDeviceId(firstHost?.id ?? m.initial.devices[0]?.id ?? null);
    setSelectedLinkId(null);
    if (firstHost) setPingFromId(firstHost.id);
    const otherIp = m.initial.devices.find((d) => d.id !== firstHost?.id && d.ip)?.ip;
    if (otherIp) setPingToIp(otherIp);
  };

  const handleCheckMission = () => {
    const res = activeMission.check(missionNet);
    setMissionFeedback(res);
    if (!missionHintShown) {
      practice.attempt(activeMission.id, res.ok);
    }
    if (res.ok && !stored.completedMissions.includes(activeMission.id)) {
      setStored((prev) => ({ ...prev, completedMissions: [...prev.completedMissions, activeMission.id] }));
    }
  };

  const handleExportPng = async () => {
    if (!svgRef.current) return;
    try {
      await svgToPng(svgRef.current, 'network-diagram.png', 1600, token('--background'));
      setStatusNotice('تم تنزيل مخطط الشبكة بصيغة PNG.');
    } catch {
      setStatusNotice('تعذر تصدير الصورة. حاول مرة أخرى.');
    }
  };

  const handleResetAll = () => {
    setStored({ net: STARTER_NETWORK, completedMissions: [] });
    setPingResult(null);
    setConnectFromId(null);
    setSelectedDeviceId('pc1');
    setSelectedLinkId(null);
    setConfirmReset(false);
    setStatusNotice('تمت استعادة الشبكة الافتراضية.');
  };

  return (
    <div className="space-y-4">
      {/* Mode bar & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="اختر وضع المحاكي"
          value={mode}
          onChange={(m: LabMode) => {
            setMode(m);
            setPingResult(null);
            setConnectFromId(null);
          }}
          options={[
            { id: 'sandbox', label: 'المختبر الحر' },
            { id: 'missions', label: 'المهمات وإصلاح الأعطال' },
            { id: 'topology', label: 'مقارنة الطوبولوجيات' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {mode !== 'topology' && (
            <Button type="button" variant="outline" size="sm" onClick={handleExportPng} className="gap-1.5">
              <ImageIcon className="h-4 w-4" />
              تصدير PNG
            </Button>
          )}

          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs">
              <span className="font-bold text-destructive">هل تريد مسح التعديلات والبدء من جديد؟</span>
              <Button type="button" size="sm" variant="destructive" onClick={handleResetAll}>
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
      </div>

      {statusNotice && (
        <div aria-live="polite" className="rounded-2xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary">
          {statusNotice}
        </div>
      )}

      {mode === 'topology' ? (
        <NetworkTopologyPanel />
      ) : (
        <>
          {mode === 'missions' && (
            <NetworkMissionsBar
              subMode={missionSubMode}
              activeMission={activeMission}
              completedIds={stored.completedMissions}
              showHint={missionHintShown}
              feedback={missionFeedback}
              onSubModeChange={(sub) => {
                setMissionSubMode(sub);
                const first = NETWORK_MISSIONS.find((m) => m.mode === sub);
                if (first) loadMission(first);
              }}
              onSelectMission={loadMission}
              onShowHint={() => {
                if (!missionHintShown) practice.skip(activeMission.id);
                setMissionHintShown(true);
              }}
              onCheck={handleCheckMission}
              onResetMission={() => loadMission(activeMission)}
            />
          )}

          <LabLayout
            controls={
              <>
                <NetworkPalettePanel
                  tool={tool}
                  medium={medium}
                  connectFromName={connectFromId ? (deviceNameById.get(connectFromId) ?? connectFromId) : null}
                  onToolChange={(t) => { setTool(t); setConnectFromId(null); }}
                  onMediumChange={setMedium}
                  onAddDevice={(k) => addDeviceAt(k)}
                />

                {/* Inspector */}
                <NetworkInspector
                  device={selectedDevice}
                  link={selectedLink}
                  deviceNameById={deviceNameById}
                  onUpdateDevice={(id, patch) =>
                    setCurrentNet((prev) => ({
                      ...prev,
                      devices: prev.devices.map((d) => (d.id === id ? { ...d, ...patch } : d)),
                    }))
                  }
                  onNudgeDevice={(id, dx, dy) =>
                    setCurrentNet((prev) => ({
                      ...prev,
                      devices: prev.devices.map((d) =>
                        d.id === id
                          ? { ...d, x: Math.max(36, Math.min(STAGE_W - 36, d.x + dx)), y: Math.max(36, Math.min(STAGE_H - 46, d.y + dy)) }
                          : d,
                      ),
                    }))
                  }
                  onDeleteDevice={(id) => {
                    setCurrentNet((prev) => ({
                      devices: prev.devices.filter((d) => d.id !== id),
                      links: prev.links.filter((l) => l.a !== id && l.b !== id),
                    }));
                    setSelectedDeviceId(null);
                  }}
                  onRunDhcp={handleRunDhcp}
                  onUpdateLink={(id, patch) =>
                    setCurrentNet((prev) => ({
                      ...prev,
                      links: prev.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
                    }))
                  }
                  onDeleteLink={(id) => {
                    setCurrentNet((prev) => ({ ...prev, links: prev.links.filter((l) => l.id !== id) }));
                    setSelectedLinkId(null);
                  }}
                />
              </>
            }
            stage={
              <NetworkStageSvg
                svgRef={svgRef}
                net={currentNet}
                selectedDeviceId={selectedDeviceId}
                selectedLinkId={selectedLinkId}
                connectFromId={connectFromId}
                pingResult={pingResult}
                pingRunId={pingRunId}
                interactiveMode={tool}
                onSelectDevice={handleSelectDevice}
                onSelectLink={handleSelectLink}
                onMoveDevice={(id, x, y) =>
                  setCurrentNet((prev) => ({
                    ...prev,
                    devices: prev.devices.map((d) => (d.id === id ? { ...d, x, y } : d)),
                  }))
                }
                onDropPaletteKind={(k, x, y) => addDeviceAt(k, x, y)}
              />
            }
            footer={
              <NetworkPingAuditPanel
                devices={currentNet.devices}
                deviceNameById={deviceNameById}
                pingFromId={effectivePingFrom}
                pingToIp={pingToIp}
                knownTargetIps={knownTargetIps}
                pingResult={pingResult}
                cost={cost}
                auditIssues={auditIssues}
                onPingFromChange={setPingFromId}
                onPingToChange={setPingToIp}
                onRunPing={handleRunPing}
              />
            }
          />
        </>
      )}
    </div>
  );
};

export default NetworkLab;
