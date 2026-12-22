import React, { useMemo, useState } from 'react';
import { Lock, LockOpen, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { COMMON_PORTS, compressIpv6, expandIpv6 } from './ip-math';

const IPV6_PRESETS = [
  { label: 'توثيق (RFC 3849)', value: '2001:0db8:0000:0000:0000:0000:0000:0001' },
  { label: 'محلي للرابط', value: 'fe80::1' },
  { label: 'سلسلتا أصفار متساويتان', value: '2001:0db8:0000:0000:0001:0000:0000:0001' },
  { label: 'صفر مفرد لا يضغط', value: '2001:0db8:0000:0001:0001:0001:0001:0001' },
  { label: 'عنوان الإرجاع', value: '::1' },
];

export const IpIpv6PortsPanel: React.FC = () => {
  const [ipv6Input, setIpv6Input] = useState(IPV6_PRESETS[0].value);
  const [portQuery, setPortQuery] = useState('');

  const expanded = useMemo(() => expandIpv6(ipv6Input), [ipv6Input]);
  const compressed = useMemo(() => compressIpv6(ipv6Input), [ipv6Input]);

  const filteredPorts = useMemo(() => {
    const q = portQuery.trim().toLowerCase();
    if (!q) return COMMON_PORTS;
    return COMMON_PORTS.filter(
      (p) =>
        p.port.toLowerCase().includes(q) ||
        p.service.toLowerCase().includes(q) ||
        p.arabicName.includes(q) ||
        p.description.includes(q) ||
        p.protocol.toLowerCase().includes(q),
    );
  }, [portQuery]);

  return (
    <div className="space-y-4">
      <LabPanel title="مساعد عناوين IPv6 (التوسيع والضغط وفق RFC 5952)">
        <div className="space-y-3">
          <div>
            <label htmlFor="ipv6-input" className="mb-1 block text-xs font-bold text-foreground">
              أدخل عنوان IPv6 (مضغوطا أو كاملا)
            </label>
            <input
              id="ipv6-input"
              type="text"
              dir="ltr"
              value={ipv6Input}
              onChange={(e) => setIpv6Input(e.target.value)}
              placeholder="2001:db8::1"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {IPV6_PRESETS.map((p) => (
              <Button key={p.label} type="button" size="sm" variant="outline" onClick={() => setIpv6Input(p.value)}>
                {p.label}
              </Button>
            ))}
          </div>

          <div aria-live="polite">
            {expanded && compressed ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="text-[11px] font-bold text-muted-foreground">الصيغة الكاملة (Expanded — 128 بت)</div>
                  <div className="mt-1 break-all font-mono text-sm font-black text-foreground" dir="ltr">
                    {expanded}
                  </div>
                </div>
                <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3">
                  <div className="text-[11px] font-bold text-muted-foreground">الصيغة المضغوطة (RFC 5952 Compressed)</div>
                  <div className="mt-1 break-all font-mono text-sm font-black text-primary" dir="ltr">
                    {compressed}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive">
                صيغة عنوان IPv6 غير صالحة. استخدم 8 مجموعات سداسية عشرية مفصولة بنقطتين، أو استخدم «::» مرة واحدة فقط لاختصار الأصفار.
              </div>
            )}
          </div>

          <ul className="list-disc space-y-1 ps-5 text-xs leading-relaxed text-muted-foreground">
            <li>احذف الأصفار البادئة داخل كل مجموعة (مثلا <code dir="ltr">0db8</code> تصبح <code dir="ltr">db8</code>، و<code dir="ltr">0000</code> تصبح <code dir="ltr">0</code>).</li>
            <li>اختصر أطول سلسلة متتالية من مجموعات الأصفار (مجموعتان أو أكثر) إلى <code dir="ltr">::</code> مرة واحدة فقط؛ ولا يختصر الصفر المفرد.</li>
            <li>عند تساوي طول سلسلتين من الأصفار، يختصر الموضع الأيسر أولا، وتكتب الحروف صغيرة وفق RFC 5952.</li>
          </ul>
        </div>
      </LabPanel>

      <LabPanel title="جدول المنافذ الشائعة (Common Ports)">
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="text"
              aria-label="ابحث في جدول المنافذ الشائعة"
              value={portQuery}
              onChange={(e) => setPortQuery(e.target.value)}
              placeholder="ابحث برقم المنفذ أو اسم الخدمة (مثل 443 أو DNS)..."
              className="w-full rounded-xl border border-border bg-background py-2 pe-9 ps-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pe-2 font-black">المنفذ</th>
                <th className="py-2 px-2 font-black">البروتوكول</th>
                <th className="py-2 px-2 font-black">الخدمة</th>
                <th className="py-2 px-2 font-black">الأمان</th>
                <th className="py-2 ps-2 font-black">الوظيفة</th>
              </tr>
            </thead>
            <tbody>
              {filteredPorts.map((p) => (
                <tr key={p.port} className="border-b border-border/60">
                  <td className="py-2.5 pe-2 font-mono font-black text-primary" dir="ltr">{p.port}</td>
                  <td className="py-2.5 px-2 font-mono text-muted-foreground" dir="ltr">{p.protocol}</td>
                  <td className="py-2.5 px-2">
                    <span className="font-mono font-black text-foreground" dir="ltr">{p.service}</span>
                    <span className="ms-1.5 text-muted-foreground">({p.arabicName})</span>
                  </td>
                  <td className="py-2.5 px-2">
                    {p.encrypted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
                        <Lock className="h-3 w-3" aria-hidden /> مشفر
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-bold text-warning">
                        <LockOpen className="h-3 w-3" aria-hidden /> غير مشفر
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 ps-2 text-muted-foreground">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LabPanel>
    </div>
  );
};
