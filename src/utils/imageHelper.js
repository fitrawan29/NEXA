/**
 * Image compression helper using native browser HTML5 Canvas.
 * Compresses an image file down to a lightweight JPEG Data URL (~10-15KB).
 *
 * @param {File} file
 * @param {number} maxWidth
 * @param {number} maxHeight
 * @param {number} quality
 * @returns {Promise<string>} Data URL (JPEG)
 */
export const compressImageFile = (file, maxWidth = 200, maxHeight = 200, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('Pilih berkas gambar terlebih dahulu.'));
    if (!file.type || !file.type.startsWith('image/')) {
      return reject(new Error('Format berkas harus berupa gambar (JPEG, PNG, dsb).'));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gagal memproses gambar.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (!width || !height || width <= 0 || height <= 0) {
          return reject(new Error('Dimensi gambar tidak valid.'));
        }
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round(height * (maxWidth / width));
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round(width * (maxHeight / height));
            height = maxHeight;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const supportsWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp');
        const targetMime = supportsWebp ? 'image/webp' : 'image/jpeg';
        if (targetMime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL(targetMime, quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

/**
 * Compresses an existing base64 data:image/... URL to a lightweight WebP/JPEG data URL.
 */
export const compressDataUrlImage = (dataUrl, maxWidth = 720, maxHeight = 720, quality = 0.72) => {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return resolve(dataUrl);
    }
    // Skip tiny images (< 25 KB) to avoid unnecessary re-encoding
    if (dataUrl.length < 34000) return resolve(dataUrl);

    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (!width || !height) return resolve(dataUrl);
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round(height * (maxWidth / width));
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round(width * (maxHeight / height));
            height = maxHeight;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const supportsWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp');
        const targetMime = supportsWebp ? 'image/webp' : 'image/jpeg';
        if (targetMime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL(targetMime, quality);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch (_) {
        resolve(dataUrl);
      }
    };
    img.src = dataUrl;
  });
};

/**
 * Scans rich HTML (e.g. ReactQuill output) for pasted raw base64 <img> tags
 * and compresses them to lightweight WebP/JPEG to protect Postgres 500 MB & 5 GB Egress.
 */
export const compressHtmlEmbeddedImages = async (html, maxWidth = 720, maxHeight = 720, quality = 0.72) => {
  if (!html || typeof html !== 'string' || !html.includes('data:image/')) return html;
  const regex = /data:image\/(?:png|jpeg|jpg|bmp|gif|webp);base64,[A-Za-z0-9+/=]+/g;
  const matches = html.match(regex);
  if (!matches || matches.length === 0) return html;

  const uniqueMatches = [...new Set(matches)];
  let result = html;
  for (const rawDataUrl of uniqueMatches) {
    const compressed = await compressDataUrlImage(rawDataUrl, maxWidth, maxHeight, quality);
    if (compressed && compressed !== rawDataUrl) {
      result = result.split(rawDataUrl).join(compressed);
    }
  }
  return result;
};
