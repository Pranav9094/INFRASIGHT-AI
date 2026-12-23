import type { StoredPhoto } from './fieldWorkflow';

const MAX_IMAGE_EDGE = 1280;
const MAX_COMPRESSED_BYTES = 800_000;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('The resized photo could not be read.'));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error('The resized photo could not be read.'));
    reader.readAsDataURL(blob);
  });
}

export async function resizePhoto(file: File): Promise<StoredPhoto> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image.');
  }
  if (file.size < 1 || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose an image smaller than 10 MB.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This image could not be opened. Try another JPEG, PNG or WebP file.');
  }

  try {
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('Photo resizing is unavailable in this browser.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let quality = 0.78;
    let blob: Blob | null = null;
    while (quality >= 0.42) {
      blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', quality);
      });
      if (blob === null) throw new Error('The selected photo could not be resized.');
      if (blob.size <= MAX_COMPRESSED_BYTES) break;
      quality -= 0.12;
    }
    if (blob === null || blob.size > MAX_COMPRESSED_BYTES) {
      throw new Error('The resized photo is still too large. Choose a smaller image.');
    }

    return {
      name: file.name.replace(/\.[^.]+$/, '') + '.jpg',
      type: 'image/jpeg',
      size: blob.size,
      dataUrl: await blobToDataUrl(blob),
    };
  } finally {
    bitmap.close();
  }
}
