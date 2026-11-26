import { BadRequestException } from '@nestjs/common';

const MAX_IMAGE_DATA_LENGTH = 600_000;
const DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;

export function sanitizeImageUrl(value?: string | null): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';

  if (trimmed.length > MAX_IMAGE_DATA_LENGTH) {
    throw new BadRequestException(
      'حجم صورة الشعار كبير جداً، يرجى اختيار صورة أصغر من 450 كيلوبايت',
    );
  }

  if (trimmed.startsWith('/images/') && !trimmed.includes('..')) {
    return trimmed;
  }

  if (DATA_IMAGE_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // invalid URL
  }

  throw new BadRequestException(
    'صيغة الشعار غير صالحة. استخدم صورة PNG / JPG / WebP أو رابط https صالح',
  );
}
