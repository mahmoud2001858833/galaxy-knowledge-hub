/** Opens an image the student picked, on this device only, scaled down so weak devices cope. Throws an Arabic message. */
export async function readImage(file: File, maxSide = 1400): Promise<HTMLCanvasElement> {
  if (!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type)) throw new Error('اختر ملف صورة: PNG أو JPG أو WebP.');
  if (file.size > 25 * 1024 * 1024) throw new Error('الصورة أكبر من 25 ميغابايت. اختر صورة أصغر.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error('تعذّر فتح الصورة. جرّب ملفًا آخر.')); img.src = url; });
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('المتصفح لا يدعم معالجة الصور.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally { URL.revokeObjectURL(url); }
}
