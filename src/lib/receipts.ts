/**
 * Receipt upload limits, matching the API: JPEG, PNG or PDF, at most 4 MB
 * (RECEIPT_MAX_BYTES in megatrons-api, kept under Vercel's request size limit).
 * The API checks the file's leading bytes against its declared type, so we do too.
 */
export const RECEIPT_ACCEPT = 'image/jpeg,image/png,application/pdf';
export const RECEIPT_MAX_BYTES = 4 * 1024 * 1024;
export const RECEIPT_LIMITS = 'JPG, PNG or PDF, up to 4 MB';

type ReceiptType = 'image/jpeg' | 'image/png' | 'application/pdf';

const DECLARED: Record<string, ReceiptType> = {
  'image/jpeg': 'image/jpeg',
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/png': 'image/png',
  'application/pdf': 'application/pdf',
};

const BY_EXTENSION: Record<string, ReceiptType> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };

function sniff(bytes: Uint8Array): ReceiptType | null {
  const starts = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (starts([0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return 'application/pdf'; // %PDF-
  return null;
}

/** Returns why a file can't be sent as a receipt, or null when it can. */
export async function receiptFileError(file: File): Promise<string | null> {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const declared = file.type ? DECLARED[file.type] : BY_EXTENSION[extension];
  if (!declared) return `That file type isn't accepted. Use a ${RECEIPT_LIMITS}.`;
  if (file.size === 0) return 'That file is empty. Choose another receipt.';
  if (file.size > RECEIPT_MAX_BYTES) return `That file is ${formatFileSize(file.size)}. Receipts can be up to 4 MB.`;
  try {
    const actual = sniff(new Uint8Array(await file.slice(0, 8).arrayBuffer()));
    if (actual !== declared) return "That file doesn't look like a real JPG, PNG or PDF. Export or screenshot the receipt and try again.";
  } catch {
    return "Couldn't read that file. Choose it again.";
  }
  return null;
}

/** The file with its type set from its extension when the browser left it blank, so the API can match it. */
export function asReceiptFile(file: File): File {
  if (file.type) return file;
  const type = BY_EXTENSION[file.name.split('.').pop()?.toLowerCase() ?? ''];
  return type ? new File([file], file.name, { type }) : file;
}

export function formatFileSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
}
