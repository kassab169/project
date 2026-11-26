const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export async function readAndCompressLogoFile(
  file: File,
  maxDimension = 320,
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    throw new Error('يرجى اختيار صورة بصيغة PNG أو JPG أو WebP فقط');
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('حجم الصورة الأصلي كبير جداً (الحد الأقصى 10 ميجابايت)');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذر معالجة الصورة في المتصفح');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Keep transparency via PNG first; fall back to WebP/JPEG if encoded data is too large
    let dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.length > 350_000) {
      dataUrl = canvas.toDataURL('image/webp', 0.86);
    }
    if (dataUrl.length > 450_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    }
    if (dataUrl.length > 550_000) {
      throw new Error('تعذر ضغط الشعار للحجم المطلوب، يرجى اختيار صورة أبسط');
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
