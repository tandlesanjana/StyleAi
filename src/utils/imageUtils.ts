export interface ProcessedImageResult {
  dataUrl: string;
  mimeType: string;
  compressed: boolean;
  originalSizeBytes: number;
  finalSizeBytes: number;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw upload limit before client-side compression
const COMPRESS_THRESHOLD_BYTES = 1.5 * 1024 * 1024; // Compress images larger than 1.5 MB
const MAX_DIMENSION_PX = 1600;
const MAX_FINAL_DATA_URL_BYTES = 8 * 1024 * 1024; // Keep encoded payload well under server limit

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This image file could not be decoded. Please try a JPG, PNG, or WEBP photo.'));
    img.src = src;
  });
}

function estimateBase64Bytes(dataUrl: string): number {
  const base64Part = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  return Math.floor((base64Part.length * 3) / 4);
}

/**
 * Validates format and size, and resizes/compresses large photos client-side
 * so uploads stay fast and reliable without hitting server payload limits.
 */
export async function processImageFile(file: File): Promise<ProcessedImageResult> {
  if (!file) {
    throw new Error('No image file selected.');
  }

  const normalizedType = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  if (!normalizedType || !ALLOWED_IMAGE_MIME_TYPES.has(normalizedType)) {
    throw new Error('Unsupported image format. Please upload a JPG, PNG, or WEBP image.');
  }

  if (file.size === 0) {
    throw new Error('The selected image file is empty. Please choose another photo.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Image is too large (${sizeMB} MB). Please upload an image under 15 MB.`);
  }

  const originalDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(originalDataUrl);

  const needsResize = img.width > MAX_DIMENSION_PX || img.height > MAX_DIMENSION_PX;
  const needsCompression = file.size > COMPRESS_THRESHOLD_BYTES;

  if (!needsResize && !needsCompression) {
    return {
      dataUrl: originalDataUrl,
      mimeType: normalizedType,
      compressed: false,
      originalSizeBytes: file.size,
      finalSizeBytes: estimateBase64Bytes(originalDataUrl),
    };
  }

  // Scale down proportionally to fit within MAX_DIMENSION_PX
  let targetWidth = img.width;
  let targetHeight = img.height;
  if (needsResize) {
    const scale = Math.min(MAX_DIMENSION_PX / img.width, MAX_DIMENSION_PX / img.height);
    targetWidth = Math.max(1, Math.round(img.width * scale));
    targetHeight = Math.max(1, Math.round(img.height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable to optimize this image.');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Use JPEG for broad compatibility and smaller payload sizes
  const outputMime = normalizedType === 'image/webp' ? 'image/webp' : 'image/jpeg';
  let quality = 0.85;
  let compressedDataUrl = canvas.toDataURL(outputMime, quality);

  // If still large, step down quality gracefully
  while (estimateBase64Bytes(compressedDataUrl) > 3 * 1024 * 1024 && quality > 0.5) {
    quality = Math.max(0.5, quality - 0.15);
    compressedDataUrl = canvas.toDataURL(outputMime, quality);
  }

  const finalSizeBytes = estimateBase64Bytes(compressedDataUrl);
  if (finalSizeBytes > MAX_FINAL_DATA_URL_BYTES) {
    throw new Error('This image is still too large after optimization. Please choose a smaller photo.');
  }

  return {
    dataUrl: compressedDataUrl,
    mimeType: outputMime,
    compressed: true,
    originalSizeBytes: file.size,
    finalSizeBytes,
  };
}
