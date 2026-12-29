export interface Picked {
  path?: string; // already uploaded
  blob?: Blob;
  thumb?: Blob;
  url: string;
  full?: string;
}

/** Resize to JPEG in the browser before upload. */
export async function shrink(file: File, max = 1280, quality = 0.8): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = src;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not convert photo'))), 'image/jpeg', quality));
  } finally {
    URL.revokeObjectURL(src);
  }
}
