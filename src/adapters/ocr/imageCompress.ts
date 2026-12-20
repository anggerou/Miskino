export interface CompressedImageResult {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export async function compressReceiptImage(
  file: Blob,
  maxEdge = 1200,
  quality = 0.78
): Promise<CompressedImageResult> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return {
      blob: file,
      mimeType: file.type || 'image/jpeg',
      width,
      height,
      sizeBytes: file.size,
    };
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob(
      (b) => resolve(b ?? file),
      'image/jpeg',
      quality
    );
  });

  canvas.width = 0;
  canvas.height = 0;

  return {
    blob,
    mimeType: 'image/jpeg',
    width: targetW,
    height: targetH,
    sizeBytes: blob.size,
  };
}
