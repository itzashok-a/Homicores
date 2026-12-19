import { supabase } from './supabase';

async function optimizeImageToWebp(file: File): Promise<{ blob: Blob; ext: string; mime: string }> {
  if (typeof document === 'undefined' || file.type === 'image/gif') {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    return { blob: file, ext, mime: file.type || 'image/png' };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          resolve({ blob: file, ext: 'webp', mime: file.type });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (webpBlob) => {
            URL.revokeObjectURL(objUrl);
            if (webpBlob && webpBlob.size > 0 && webpBlob.size < file.size * 1.1) {
              resolve({ blob: webpBlob, ext: 'webp', mime: 'image/webp' });
            } else {
              const fallbackExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
              resolve({ blob: file, ext: fallbackExt, mime: file.type || 'image/jpeg' });
            }
          },
          'image/webp',
          0.86
        );
      } catch {
        URL.revokeObjectURL(objUrl);
        const fallbackExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        resolve({ blob: file, ext: fallbackExt, mime: file.type || 'image/jpeg' });
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      const fallbackExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      resolve({ blob: file, ext: fallbackExt, mime: file.type || 'image/jpeg' });
    };

    img.src = objUrl;
  });
}

export async function uploadStoreImage(
  file: File,
  folder: 'products' | 'banners' = 'products'
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Please select a valid image file (JPG, PNG, WEBP).' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { ok: false, error: 'Image must be smaller than 10 MB.' };
  }

  const { blob, ext, mime } = await optimizeImageToWebp(file);
  if (blob.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Compressed image still exceeds 5 MB limit.' };
  }

  const safeSlug = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 32);

  const objectPath = `${folder}/${Date.now()}-${safeSlug || 'img'}.${ext}`;
  const { error } = await supabase.storage
    .from('store-media')
    .upload(objectPath, blob, { contentType: mime, upsert: false });

  if (error) {
    return { ok: false, error: error.message };
  }

  const { data } = supabase.storage.from('store-media').getPublicUrl(objectPath);
  return { ok: true, url: data.publicUrl };
}
