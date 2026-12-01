const MAX_INPUT_BYTES = 8 * 1024 * 1024; // 8 MB file limit before resize
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface CompressImageOptions {
  maxWidth?: number;
  squareCrop?: boolean;
  quality?: number;
}

export function getEstimatedLocalStorageUsageBytes(): number {
  try {
    let total = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const value = window.localStorage.getItem(key) ?? '';
      total += (key.length + value.length) * 2;
    }
    return total;
  } catch {
    return 0;
  }
}

export function assertLocalStorageHeadroom(additionalChars: number): void {
  const usedBytes = getEstimatedLocalStorageUsageBytes();
  const projected = usedBytes + additionalChars * 2;
  // Keep comfortable headroom under typical 5 MB browser limit
  if (projected > 4_300_000) {
    throw new Error(
      'Penyimpanan lokal hampir penuh. Hapus sebagian foto atau paket offline sebelum menyimpan foto baru.',
    );
  }
}

/**
 * Memvalidasi tipe & ukuran berkas lalu mengompresnya via Canvas di sisi klien.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {},
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Ukuran file foto maksimal 8 MB.');
  }

  const maxWidth = options.maxWidth ?? 720;
  const quality = options.quality ?? 0.72;
  const squareCrop = options.squareCrop ?? false;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas foto.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Berkas gambar tidak dapat diproses.'));
    el.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban tidak mendukung pemrosesan gambar lokal.');
  }

  if (squareCrop) {
    const size = Math.min(img.width, img.height);
    const sx = (img.width - size) / 2;
    const sy = (img.height - size) / 2;
    const targetSize = Math.min(maxWidth, size);
    canvas.width = targetSize;
    canvas.height = targetSize;
    ctx.drawImage(img, sx, sy, size, size, 0, 0, targetSize, targetSize);
  } else {
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  const compressed = canvas.toDataURL('image/jpeg', quality);
  assertLocalStorageHeadroom(compressed.length);
  return compressed;
}
