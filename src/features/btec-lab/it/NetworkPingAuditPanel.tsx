import React from 'react';
import { AlertTriangle, CheckCircle2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import type { AuditIssue, Device, NetworkCost, PingResult } from './network-sim';

interface NetworkPingAuditPanelProps {
  devices: Device[];
  deviceNameById: Map<string, string>;
  pingFromId: string;
  pingToIp: string;
  knownTargetIps: { label: string; ip: string }[];
  pingResult: PingResult | null;
  cost: NetworkCost;
  auditIssues: AuditIssue[];
  onPingFromChange: (id: string) => void;
  onPingToChange: (ip: string) => void;
  onRunPing: () => void;
}

export const NetworkPingAuditPanel: React.FC<NetworkPingAuditPanelProps> = ({
  devices,
  deviceNameById,
  pingFromId,
  pingToIp,
  knownTargetIps,
  pingResult,
  cost,
  auditIssues,
  onPingFromChange,
  onPingToChange,
  onRunPing,
}) => {
  return (
    <div className="space-y-4">
      <LabPanel title="اختبار الاتصال (Ping) وتتبع الطبقات (OSI / TCP-IP)">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <div>
            <label htmlFor="ping-from" className="mb-1 block text-[11px] font-bold text-muted-foreground">
              الجهاز المصدر
            </label>
            <select
              id="ping-from"
              value={pingFromId}
              onChange={(e) => onPingFromChange(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}{d.ip ? ` (${d.ip})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ping-to" className="mb-1 block text-[11px] font-bold text-muted-foreground">
              عنوان الوجهة (IP)
            </label>
            <input
              id="ping-to"
              type="text"
              dir="ltr"
              list="network-known-ips"
              value={pingToIp}
              onChange={(e) => onPingToChange(e.target.value)}
              placeholder="192.168.2.10"
              className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <datalist id="network-known-ips">
              {knownTargetIps.map((item) => (
                <option key={`${item.label}-${item.ip}`} value={item.ip}>{item.label}</option>
              ))}
            </datalist>
          </div>
          <div className="flex items-end">
            <Button type="button" size="sm" onClick={onRunPing} className="w-full gap-1.5 sm:w-auto">
              <Send className="h-4 w-4" />
              أرسل Ping
            </Button>
          </div>
        </div>

        <div aria-live="polite" className="mt-3">
          {pingResult && (
            <div className="space-y-2.5">
              <div
                className={
                  pingResult.ok
                    ? 'rounded-2xl border border-success/40 bg-success/10 p-3 text-xs font-black text-success'
                    : 'rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-black text-destructive'
                }
              >
                {pingResult.ok
                  ? `نجح الاتصال! وصلت الحزمة وعاد الرد عبر ${pingResult.path.length} أجهزة.`
                  : `فشل الاتصال: ${pingResult.reason}`}
              </div>

              {pingResult.steps.length > 0 && (
                <ol className="space-y-1.5">
                  {pingResult.steps.map((st, idx) => (
                    <li key={idx} className="rounded-xl border border-border bg-background px-3 py-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-black text-foreground">
                          {idx + 1}. {deviceNameById.get(st.deviceId) ?? st.deviceId}
                        </span>
                        {st.layer && (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                            {st.layer}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 leading-relaxed text-muted-foreground">{st.text}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </LabPanel>

      <LabReadouts
        items={[
          { label: 'الأجهزة', value: String(cost.devices), tone: 'primary' },
          { label: 'الكابلات', value: String(cost.cables), unit: `(${cost.fibre} ألياف)`, tone: 'gold' },
          { label: 'المنافذ', value: String(cost.ports), unit: 'منفذ', tone: 'success' },
          { label: 'وحدات التكلفة', value: String(cost.totalUnits), unit: 'وحدة', tone: 'warning' },
        ]}
      />

      <LabPanel title={`تدقيق الشبكة التلقائي (${auditIssues.length} ملاحظات)`}>
        {auditIssues.length === 0 ? (
          <div className="flex items-center gap-2 text-xs font-bold text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            لا توجد أخطاء أو تحذيرات أمنية أو تصميمية في الشبكة الحالية.
          </div>
        ) : (
          <ul className="space-y-2">
            {auditIssues.map((iss) => (
              <li
                key={iss.id}
                className={
                  iss.severity === 'error'
                    ? 'rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs'
                    : 'rounded-xl border border-warning/40 bg-warning/10 p-2.5 text-xs'
                }
              >
                <div className={iss.severity === 'error' ? 'flex items-center gap-1.5 font-black text-destructive' : 'flex items-center gap-1.5 font-black text-warning'}>
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{iss.title}</span>
                </div>
                <p className="mt-0.5 text-muted-foreground">{iss.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </LabPanel>
    </div>
  );
};
