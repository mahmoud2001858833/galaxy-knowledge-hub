import type { Sim } from './sim';
import { fitLine, fmt } from './format';
import { columnOf } from './columns';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A lab report ready to print or save as PDF, made only from what the student measured. */
export function openReport(sim: Sim, graph: SVGSVGElement | null) {
  const w = window.open('', '_blank'); if (!w) return false;
  const d = sim.def, cols = (d.record ?? []).map((id) => columnOf(d, id));
  const g = d.graphs?.find((x) => !x.show || x.show(sim.v));
  const line = g ? fitLine(sim.rows.map((r) => [Number(r[g.x]), Number(r[g.y])])) : null;
  const css = getComputedStyle(document.documentElement);
  const svg = graph ? new XMLSerializer().serializeToString(graph).replace(/hsl\(var\(--([\w-]+)\)\)/g, (_, n) => ({ primary: '#1f5f8b', gold: '#b9892b', success: '#2e7d4f', border: '#d8d4c8', card: '#fff', foreground: '#16252c', 'muted-foreground': '#5b676c' } as Record<string, string>)[n] ?? `hsl(${css.getPropertyValue(`--${n}`)})`) : '';
  const date = new Date().toLocaleDateString('ar-JO', { year: 'numeric', month: 'long', day: 'numeric' });
  w.document.write(`<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><title>تقرير: ${esc(d.title)}</title><style>
body{font:16px/1.9 Cairo,Tahoma,sans-serif;color:#16252c;max-width:760px;margin:32px auto;padding:0 24px}h1{font-size:26px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 6px;border-bottom:2px solid #c9a24b;padding-bottom:2px}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #c9ccc6;padding:5px 8px;text-align:center}.n{direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums}
.fill{border-bottom:1px dotted #888;display:inline-block;min-width:200px;height:1.6em}.lines div{border-bottom:1px dotted #999;height:2.1em}svg{max-width:460px;display:block;margin:8px auto}@media print{button{display:none}}button{font:inherit;padding:8px 20px;margin-top:24px}</style>
<h1>${esc(d.title)}</h1><div>${date}</div><p>الاسم: <span class="fill"></span> الصف: <span class="fill" style="min-width:110px"></span></p>
<h2>الهدف</h2><p>${esc(d.aim)}</p>
<h2>القراءات</h2><table><tr><th>#</th>${cols.map((c) => `<th>${esc(c.label)}${c.unit ? ` (${esc(c.unit)})` : ''}</th>`).join('')}</tr>${sim.rows.map((r, i) => `<tr><td>${i + 1}</td>${cols.map((c) => `<td class="n">${esc(c.show(r[c.id]))}</td>`).join('')}</tr>`).join('')}</table>
${g ? `<h2>${esc(g.title)}</h2>${svg}${line && sim.rows.length > 2 ? `<p>ميل أفضل خط مستقيم: <span class="n">${fmt(line.a, 3)}</span>، ومعامل التحديد <span class="n">R² = ${fmt(line.r2, 3)}</span></p>` : ''}` : ''}
<h2>ما أستنتجه</h2><div class="lines"><div></div><div></div><div></div></div><h2>مصادر الخطأ في التجربة الحقيقية</h2><div class="lines"><div></div><div></div></div>
<button onclick="print()">اطبع أو احفظ PDF</button><p style="font-size:12px;color:#5b676c">أُنجزت على محاكاة آفاق العلم. الاستنتاج يكتبه الطالب.</p></html>`);
  w.document.close();
  return true;
}
