export type PreprocessMode = 'enhanced' | 'binarized';

export async function preprocessReceiptImage(
  file: Blob,
  mode: PreprocessMode = 'enhanced',
  maxLongSide = 1600
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxLongSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
    return file;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 1. Grayscale + find min/max luminance for contrast stretch
  let minLum = 255;
  let maxLum = 0;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    gray[p] = lum;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }

  const range = Math.max(1, maxLum - minLum);
  let sum = 0;
  for (let p = 0; p < gray.length; p++) {
    const stretched = Math.min(255, Math.max(0, Math.round(((gray[p] - minLum) / range) * 255)));
    gray[p] = stretched;
    sum += stretched;
  }

  const mean = sum / gray.length;
  const threshold = Math.max(60, Math.min(210, mean * 0.85));

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const val = mode === 'binarized' ? (gray[p] < threshold ? 0 : 255) : gray[p];
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);

  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', 0.88)
  );

  canvas.width = 0;
  canvas.height = 0;
  return blob;
}

export function measureSharpness(imageData: ImageData): number {
  const { width: w, height: h, data } = imageData;
  if (w < 3 || h < 3) return 0;

  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < h - 1; y += 2) {
    for (let x = 1; x < w - 1; x += 2) {
      const idx = (y * w + x) * 4;
      const center = data[idx];
      const top = data[((y - 1) * w + x) * 4];
      const bottom = data[((y + 1) * w + x) * 4];
      const left = data[(y * w + (x - 1)) * 4];
      const right = data[(y * w + (x + 1)) * 4];
      const lap = 4 * center - top - bottom - left - right;
      sumSq += lap * lap;
      count++;
    }
  }
  return count > 0 ? sumSq / count : 0;
}
