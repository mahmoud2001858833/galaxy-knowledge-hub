import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Plus, Power, Scissors, Trash2, Wifi } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import {
  DEVICE_LABELS,
  isHostKind,
  isL3Router,
  type Device,
  type FirewallRule,
  type Link,
  type LinkMedium,
  type ServerService,
} from './network-sim';

interface NetworkInspectorProps {
  device: Device | null;
  link: Link | null;
  deviceNameById: Map<string, string>;
  onUpdateDevice: (id: string, patch: Partial<Device>) => void;
  onNudgeDevice: (id: string, dx: number, dy: number) => void;
  onDeleteDevice: (id: string) => void;
  onRunDhcp: (serverId: string) => void;
  onUpdateLink: (id: string, patch: Partial<Link>) => void;
  onDeleteLink: (id: string) => void;
}

const SERVICES: { id: ServerService; label: string }[] = [
  { id: 'web', label: 'ويب (HTTP)' },
  { id: 'dns', label: 'أسماء النطاقات (DNS)' },
  { id: 'dhcp', label: 'توزيع العناوين (DHCP)' },
  { id: 'file', label: 'ملفات (File)' },
];

export const NetworkInspector: React.FC<NetworkInspectorProps> = ({
  device,
  link,
  deviceNameById,
  onUpdateDevice,
  onNudgeDevice,
  onDeleteDevice,
  onRunDhcp,
  onUpdateLink,
  onDeleteLink,
}) => {
  if (link) {
    const nameA = deviceNameById.get(link.a) ?? link.a;
    const nameB = deviceNameById.get(link.b) ?? link.b;
    return (
      <LabPanel title="إعدادات الرابط المحدد">
        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-border bg-background p-2.5 font-bold text-foreground">
            {nameA} ⇄ {nameB}
          </div>

          <div className="space-y-1.5">
            <span className="block font-bold text-muted-foreground">نوع الوسيط (Medium)</span>
            <LabChoice
              label="نوع وسيط الاتصال"
              value={link.medium}
              onChange={(m: LinkMedium) => onUpdateLink(link.id, { medium: m })}
              options={[
                { id: 'copper', label: 'نحاسي (Copper)' },
                { id: 'fibre', label: 'ألياف (Fibre)' },
                { id: 'wifi', label: 'لاسلكي (Wi-Fi)' },
              ]}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={link.up ? 'outline' : 'default'}
              onClick={() => onUpdateLink(link.id, { up: !link.up })}
              className="gap-1.5"
            >
              <Scissors className="h-4 w-4" />
              {link.up ? 'اقطع الكابل' : 'أعد وصل الكابل'}
            </Button>
            <Button type="button" size="sm" variant="destructive" onClick={() => onDeleteLink(link.id)} className="gap-1.5">
              <Trash2 className="h-4 w-4" />
              حذف الرابط
            </Button>
          </div>
        </div>
      </LabPanel>
    );
  }

  if (!device) {
    return (
      <LabPanel title="لوحة الإعدادات">
        <p className="text-xs leading-relaxed text-muted-foreground">
          انقر على أي جهاز أو رابط في المخطط لتعديل عنوان IP أو البوابة أو تشغيله وإطفائه أو قطع الكابل.
        </p>
      </LabPanel>
    );
  }

  const meta = DEVICE_LABELS[device.kind];
  const isHost = isHostKind(device.kind);
  const isRouter = isL3Router(device.kind);
  const interfaces = device.interfaces ?? [];
  const rules = device.rules ?? [];

  const toggleService = (svc: ServerService) => {
    const cur = device.services ?? [];
    const next = cur.includes(svc) ? cur.filter((s) => s !== svc) : [...cur, svc];
    onUpdateDevice(device.id, { services: next });
  };

  return (
    <LabPanel title={`إعدادات: ${device.name} (${meta.ar})`}>
      <div className="space-y-3 text-xs">
        <div>
          <label htmlFor="dev-name" className="mb-1 block font-bold text-foreground">اسم الجهاز</label>
          <input
            id="dev-name"
            type="text"
            value={device.name}
            onChange={(e) => onUpdateDevice(device.id, { name: e.target.value })}
            className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Power + Delete + Keyboard movement alternative */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            size="sm"
            variant={device.on ? 'outline' : 'default'}
            onClick={() => onUpdateDevice(device.id, { on: !device.on })}
            className="gap-1.5"
          >
            <Power className="h-4 w-4" />
            {device.on ? 'إطفاء الجهاز' : 'تشغيل الجهاز'}
          </Button>
          <Button type="button" size="sm" variant="destructive" onClick={() => onDeleteDevice(device.id)} className="gap-1.5">
            <Trash2 className="h-4 w-4" />
            حذف
          </Button>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border bg-background px-2.5 py-1.5">
          <span className="font-bold text-muted-foreground">تحريك بلوحة المفاتيح</span>
          <div className="flex items-center gap-1">
            <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="تحريك لأعلى" onClick={() => onNudgeDevice(device.id, 0, -24)}>
              <ArrowUp className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="تحريك لأسفل" onClick={() => onNudgeDevice(device.id, 0, 24)}>
              <ArrowDown className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="تحريك لليمين" onClick={() => onNudgeDevice(device.id, 24, 0)}>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="تحريك لليسار" onClick={() => onNudgeDevice(device.id, -24, 0)}>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Host IP / Mask / Gateway */}
        {isHost && (
          <div className="space-y-2 border-t border-border pt-2.5">
            <div>
              <label htmlFor="dev-ip" className="mb-1 block font-bold text-foreground">عنوان IP (IP Address)</label>
              <input
                id="dev-ip"
                type="text"
                dir="ltr"
                value={device.ip ?? ''}
                placeholder="192.168.1.10"
                onChange={(e) => onUpdateDevice(device.id, { ip: e.target.value.trim() || undefined })}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="dev-mask" className="mb-1 block font-bold text-foreground">قناع الشبكة (Subnet Mask)</label>
              <input
                id="dev-mask"
                type="text"
                dir="ltr"
                value={device.mask ?? ''}
                placeholder="255.255.255.0"
                onChange={(e) => onUpdateDevice(device.id, { mask: e.target.value.trim() || undefined })}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="dev-gw" className="mb-1 block font-bold text-foreground">البوابة الافتراضية (Gateway)</label>
              <input
                id="dev-gw"
                type="text"
                dir="ltr"
                value={device.gateway ?? ''}
                placeholder="192.168.1.1"
                onChange={(e) => onUpdateDevice(device.id, { gateway: e.target.value.trim() || undefined })}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        )}

        {/* Server services + DHCP action */}
        {device.kind === 'server' && (
          <div className="space-y-2 border-t border-border pt-2.5">
            <div className="font-bold text-foreground">خدمات الخادم</div>
            <div className="flex flex-wrap gap-1.5">
              {SERVICES.map((svc) => {
                const active = (device.services ?? []).includes(svc.id);
                return (
                  <label
                    key={svc.id}
                    className={
                      active
                        ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary bg-primary/10 px-2.5 py-1 font-bold text-primary'
                        : 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-muted-foreground'
                    }
                  >
                    <input type="checkbox" checked={active} onChange={() => toggleService(svc.id)} className="accent-primary" />
                    <span>{svc.label}</span>
                  </label>
                );
              })}
            </div>
            {(device.services ?? []).includes('dhcp') && (
              <Button type="button" size="sm" onClick={() => onRunDhcp(device.id)} className="w-full">
                توزيع العناوين تلقائيا (DHCP)
              </Button>
            )}
          </div>
        )}

        {/* Router interfaces */}
        {isRouter && (
          <div className="space-y-2 border-t border-border pt-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-foreground">واجهات الموجّه (Interfaces)</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 gap-1 px-2 text-[11px]"
                onClick={() =>
                  onUpdateDevice(device.id, {
                    interfaces: [...interfaces, { ip: `192.168.${interfaces.length + 1}.1`, mask: '255.255.255.0' }],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                أضف واجهة
              </Button>
            </div>
            {interfaces.map((ifc, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
                <input
                  type="text"
                  dir="ltr"
                  aria-label={`عنوان IP للواجهة ${idx + 1}`}
                  value={ifc.ip}
                  onChange={(e) => {
                    const next = interfaces.map((x, i) => (i === idx ? { ...x, ip: e.target.value.trim() } : x));
                    onUpdateDevice(device.id, { interfaces: next });
                  }}
                  className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  type="text"
                  dir="ltr"
                  aria-label={`قناع الواجهة ${idx + 1}`}
                  value={ifc.mask}
                  onChange={(e) => {
                    const next = interfaces.map((x, i) => (i === idx ? { ...x, mask: e.target.value.trim() } : x));
                    onUpdateDevice(device.id, { interfaces: next });
                  }}
                  className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  aria-label={`حذف الواجهة ${idx + 1}`}
                  onClick={() => onUpdateDevice(device.id, { interfaces: interfaces.filter((_, i) => i !== idx) })}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Access Point encryption toggle */}
        {device.kind === 'ap' && (
          <div className="space-y-2 border-t border-border pt-2.5">
            <Button
              type="button"
              size="sm"
              variant={device.wifiEncrypted === false ? 'default' : 'outline'}
              onClick={() => onUpdateDevice(device.id, { wifiEncrypted: device.wifiEncrypted === false })}
              className="w-full gap-1.5"
            >
              <Wifi className="h-4 w-4" />
              {device.wifiEncrypted === false ? 'فعّل تشفير WPA2/WPA3 (حاليا مفتوحة)' : 'الشبكة مشفرة (انقر لإلغاء التشفير)'}
            </Button>
          </div>
        )}

        {/* Firewall rules */}
        {device.kind === 'firewall' && (
          <div className="space-y-2 border-t border-border pt-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-foreground">قواعد جدار الحماية (Firewall Rules)</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 gap-1 px-2 text-[11px]"
                onClick={() => {
                  const newRule: FirewallRule = {
                    id: `r-${rules.length + 1}`,
                    action: 'deny',
                    src: 'any',
                    dst: 'any',
                    protocol: 'icmp',
                  };
                  onUpdateDevice(device.id, { rules: [...rules, newRule] });
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                قاعدة
              </Button>
            </div>
            {rules.length === 0 ? (
              <p className="text-muted-foreground">لا توجد قواعد منع حاليا (جميع الحزم مسموحة).</p>
            ) : (
              rules.map((rule, idx) => (
                <div key={rule.id} className="space-y-1.5 rounded-xl border border-border bg-background p-2">
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={rule.action === 'deny' ? 'destructive' : 'outline'}
                      className="h-6 px-2 text-[10px]"
                      onClick={() => {
                        const next = rules.map((r, i) =>
                          i === idx ? { ...r, action: r.action === 'deny' ? ('allow' as const) : ('deny' as const) } : r,
                        );
                        onUpdateDevice(device.id, { rules: next });
                      }}
                    >
                      {rule.action === 'deny' ? 'منع (Deny)' : 'سماح (Allow)'}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      aria-label={`حذف القاعدة ${idx + 1}`}
                      onClick={() => onUpdateDevice(device.id, { rules: rules.filter((_, i) => i !== idx) })}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      dir="ltr"
                      aria-label="عنوان المصدر في قاعدة الجدار"
                      value={rule.src ?? 'any'}
                      placeholder="المصدر (any)"
                      onChange={(e) => {
                        const next = rules.map((r, i) => (i === idx ? { ...r, src: e.target.value.trim() || 'any' } : r));
                        onUpdateDevice(device.id, { rules: next });
                      }}
                      className="rounded-lg border border-border bg-card px-2 py-1 font-mono text-[11px]"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      aria-label="عنوان الوجهة في قاعدة الجدار"
                      value={rule.dst ?? 'any'}
                      placeholder="الوجهة (any)"
                      onChange={(e) => {
                        const next = rules.map((r, i) => (i === idx ? { ...r, dst: e.target.value.trim() || 'any' } : r));
                        onUpdateDevice(device.id, { rules: next });
                      }}
                      className="rounded-lg border border-border bg-card px-2 py-1 font-mono text-[11px]"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </LabPanel>
  );
};
