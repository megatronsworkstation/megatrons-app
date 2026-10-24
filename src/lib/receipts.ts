/**
 * Receipt upload limits, matching the API: JPEG, PNG or PDF, at most 4 MB
 * (RECEIPT_MAX_BYTES in megatrons-api, kept under Vercel's request size limit).
 */
export const RECEIPT_ACCEPT = 'image/jpeg,image/png,application/pdf';
export const RECEIPT_MAX_BYTES = 4 * 1024 * 1024;

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'application/pdf'];
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|pdf)$/i;

/** Returns why a file can't be sent as a receipt, or null when it can. */
export function receiptFileError(file: File): string | null {
  const typeOk = file.type ? ALLOWED_TYPES.includes(file.type) : ALLOWED_EXTENSIONS.test(file.name);
  if (!typeOk) return 'Receipt must be a JPEG, PNG or PDF file.';
  if (file.size > RECEIPT_MAX_BYTES) return 'Receipt must be 4 MB or smaller.';
  if (file.size === 0) return 'That file is empty. Choose another receipt.';
  return null;
}

export function formatFileSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
}
