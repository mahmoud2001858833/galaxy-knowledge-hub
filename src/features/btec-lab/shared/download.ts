/** Saving a student's work to their own device. Nothing here is uploaded. */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const downloadText = (text: string, name: string, type = 'text/plain') => downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), name);

/** CSV that Excel opens with correct Arabic; cells that could run as a formula are neutralised. */
export function downloadCsv(rows: (string | number)[][], name: string) {
  const cell = (v: string | number) => {
    const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  downloadText('\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n'), name, 'text/csv');
}

export const canvasToPng = (canvas: HTMLCanvasElement, name: string) => new Promise<void>((resolve, reject) => {
  canvas.toBlob((b) => { if (b) { downloadBlob(b, name); resolve(); } else reject(new Error('png')); }, 'image/png');
});

/** An SVG element as standalone markup: computed colours are written in, so it looks the same outside the page. */
export function svgMarkup(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = [svg, ...svg.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];
  const PROPS = ['fill', 'stroke', 'stroke-width', 'opacity', 'fill-opacity', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'direction'];
  from.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const target = to[i] as SVGElement;
    for (const p of PROPS) { const v = cs.getPropertyValue(p); if (v) target.style.setProperty(p, v); }
    target.removeAttribute('class');
  });
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const box = svg.viewBox.baseVal;
  if (box && box.width) { copy.setAttribute('width', String(box.width)); copy.setAttribute('height', String(box.height)); }
  return new XMLSerializer().serializeToString(copy);
}

export const downloadSvg = (svg: SVGSVGElement, name: string) => downloadText(svgMarkup(svg), name, 'image/svg+xml');

/** Rasterise an SVG element and save it as PNG; `width` is the output width in pixels. */
export async function svgToPng(svg: SVGSVGElement, name: string, width = 1600, background?: string) {
  const box = svg.viewBox.baseVal;
  const ratio = box && box.width ? box.height / box.width : svg.clientHeight / svg.clientWidth;
  const url = URL.createObjectURL(new Blob([svgMarkup(svg)], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error('svg')); img.src = url; });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round(width * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    await canvasToPng(canvas, name);
  } finally { URL.revokeObjectURL(url); }
}
