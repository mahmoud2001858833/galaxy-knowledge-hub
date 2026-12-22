import React, { useMemo } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { downloadCsv } from '../shared/download';
import { vlsm, type VlsmRow } from './ip-math';

const CHART_VARS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5'];

interface IpVlsmPanelProps {
  network: string;
  prefix: number;
  rows: VlsmRow[];
  onNetworkChange: (v: string) => void;
  onPrefixChange: (v: number) => void;
  onRowsChange: (rows: VlsmRow[]) => void;
}

export const IpVlsmPanel: React.FC<IpVlsmPanelProps> = ({
  network,
  prefix,
  rows,
  onNetworkChange,
  onPrefixChange,
  onRowsChange,
}) => {
  const result = useMemo(
    () => vlsm(network, prefix, rows.map((r) => ({ name: r.name, hosts: r.hosts }))),
    [network, prefix, rows],
  );

  const addRow = () => {
    const nextId = `d-${rows.length + 1}-${rows.reduce((m, r) => Math.max(m, r.hosts), 0)}`;
    onRowsChange([...rows, { id: nextId, name: `قسم جديد ${rows.length + 1}`, hosts: 10 }]);
  };

  const updateRow = (id: string, patch: Partial<VlsmRow>) => {
    onRowsChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: string) => {
    if (rows.length <= 1) return;
    onRowsChange(rows.filter((r) => r.id !== id));
  };

  const exportCsv = () => {
    if (!result.ok) return;
    const csvRows: (string | number)[][] = [
      ['القسم', 'المطلوب', 'عنوان الشبكة', 'البادئة', 'القناع', 'أول مضيف', 'آخر مضيف', 'البث', 'المتاح', 'الفائض'],
      ...result.blocks.map((b) => [
        b.name,
        b.requestedHosts,
        b.network,
        `/${b.prefix}`,
        b.mask,
        b.first,
        b.last,
        b.broadcast,
        b.hosts,
        b.wastedHosts,
      ]),
    ];
    downloadCsv(csvRows, 'vlsm-plan.csv');
  };

  const totalSpace = result.totalSpace ?? Math.pow(2, 32 - Math.min(30, Math.max(0, prefix)));
  const usedSpace = result.usedSpace ?? 0;
  const freeSpace = Math.max(0, totalSpace - usedSpace);
  const usedPct = totalSpace > 0 ? Math.round((usedSpace / totalSpace) * 100) : 0;

  return (
    <div className="space-y-4">
      <LabPanel title="مخطط التقسيم متغير الطول (VLSM — سيناريو مدرسة)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px_auto]">
          <div>
            <label htmlFor="vlsm-net" className="mb-1 block text-xs font-bold text-foreground">
              عنوان الشبكة الأصلية
            </label>
            <input
              id="vlsm-net"
              type="text"
              dir="ltr"
              value={network}
              onChange={(e) => onNetworkChange(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor="vlsm-prefix" className="mb-1 block text-xs font-bold text-foreground">
              البادئة (CIDR)
            </label>
            <input
              id="vlsm-prefix"
              type="number"
              min={8}
              max={30}
              dir="ltr"
              value={prefix}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (Number.isFinite(v)) onPrefixChange(Math.min(30, Math.max(8, v)));
              }}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex items-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={addRow} className="gap-1.5">
              <Plus className="h-4 w-4" />
              أضف قسما
            </Button>
            {result.ok && (
              <Button type="button" variant="outline" size="sm" onClick={exportCsv} className="gap-1.5">
                <Download className="h-4 w-4" />
                CSV
              </Button>
            )}
          </div>
        </div>

        {/* Editable departments */}
        <div className="mt-4 space-y-2">
          {rows.map((row, idx) => (
            <div key={row.id} className="grid grid-cols-[1fr_100px_auto] items-center gap-2">
              <input
                type="text"
                aria-label={`اسم القسم ${idx + 1}`}
                value={row.name}
                onChange={(e) => updateRow(row.id, { name: e.target.value })}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <input
                type="number"
                min={1}
                max={65534}
                dir="ltr"
                aria-label={`عدد المضيفين للقسم ${row.name}`}
                value={row.hosts}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (Number.isFinite(v) && v >= 1) updateRow(row.id, { hosts: v });
                }}
                className="rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={rows.length <= 1}
                onClick={() => removeRow(row.id)}
                aria-label={`حذف قسم ${row.name}`}
              >
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          قاعدة VLSM: ترتب الأقسام تنازليا من الأكبر إلى الأصغر، ثم يعطى كل قسم أصغر قناع يكفي لعدد المضيفين المطلوب دون تداخل.
        </p>
      </LabPanel>

      {/* Space usage bar + results */}
      <div aria-live="polite">
        {!result.ok ? (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm font-bold text-destructive">
            {result.message}
          </div>
        ) : (
          <LabPanel title={`استغلال مساحة العناوين (${usedPct}% مستخدم · ${freeSpace} عنوانا متبقيا)`}>
            {/* Visual allocation bar */}
            <div className="mb-4 space-y-2">
              <div
                className="flex h-9 w-full overflow-hidden rounded-xl border border-border bg-muted/50"
                role="img"
                aria-label={`شريط توزيع مساحة العناوين: ${usedPct} بالمئة مستخدم عبر ${result.blocks.length} أقسام`}
                dir="ltr"
              >
                {result.blocks.map((b, i) => {
                  const widthPct = (b.size / totalSpace) * 100;
                  const chartVar = CHART_VARS[i % CHART_VARS.length];
                  return (
                    <div
                      key={`${b.name}-${b.network}`}
                      style={{ width: `${widthPct}%`, backgroundColor: `hsl(var(${chartVar}))` }}
                      title={`${b.name}: ${b.network}/${b.prefix} (${b.size} عنوانا)`}
                      className="flex items-center justify-center overflow-hidden border-r border-background/60 px-1 font-mono text-[10px] font-black text-primary-foreground"
                    >
                      {widthPct >= 10 ? `/${b.prefix}` : ''}
                    </div>
                  );
                })}
                {freeSpace > 0 && (
                  <div
                    style={{ width: `${(freeSpace / totalSpace) * 100}%` }}
                    className="flex items-center justify-center text-[10px] font-bold text-muted-foreground"
                  >
                    {(freeSpace / totalSpace) * 100 >= 12 ? `فارغ (${freeSpace})` : ''}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                {result.blocks.map((b, i) => (
                  <span key={`${b.name}-leg`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 font-bold">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: `hsl(var(${CHART_VARS[i % CHART_VARS.length]}))` }}
                      aria-hidden
                    />
                    <span>{b.name}</span>
                    <code className="font-mono text-[11px] text-muted-foreground" dir="ltr">/{b.prefix}</code>
                  </span>
                ))}
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-right text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pe-2 font-black">القسم (مرتب تنازليا)</th>
                    <th className="py-2 px-2 font-black">المطلوب</th>
                    <th className="py-2 px-2 font-black">عنوان الشبكة</th>
                    <th className="py-2 px-2 font-black">القناع</th>
                    <th className="py-2 px-2 font-black">نطاق المضيفين</th>
                    <th className="py-2 px-2 font-black">البث</th>
                    <th className="py-2 ps-2 font-black">المتاح / الفائض</th>
                  </tr>
                </thead>
                <tbody>
                  {result.blocks.map((b) => (
                    <tr key={`${b.name}-${b.network}`} className="border-b border-border/60">
                      <td className="py-2 pe-2 font-bold text-foreground">{b.name}</td>
                      <td className="py-2 px-2 font-mono" dir="ltr">{b.requestedHosts}</td>
                      <td className="py-2 px-2 font-mono font-bold text-primary" dir="ltr">{b.network}/{b.prefix}</td>
                      <td className="py-2 px-2 font-mono text-muted-foreground" dir="ltr">{b.mask}</td>
                      <td className="py-2 px-2 font-mono" dir="ltr">{b.first} — {b.last}</td>
                      <td className="py-2 px-2 font-mono text-muted-foreground" dir="ltr">{b.broadcast}</td>
                      <td className="py-2 ps-2 font-mono" dir="ltr">
                        <span className="font-bold text-success">{b.hosts}</span>
                        <span className="text-muted-foreground"> / {b.wastedHosts}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </LabPanel>
        )}
      </div>
    </div>
  );
};
