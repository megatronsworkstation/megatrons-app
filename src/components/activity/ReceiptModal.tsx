'use client';

import { Check, Copy, Download, ReceiptText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/context/CartContext';
import { receiptNumber } from '@/lib/receipts/format';

export function ReceiptPanel({
  purchaseId,
  customerName = 'Customer',
}: {
  purchaseId: string;
  customerName?: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [receiptNo, setReceiptNo] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    let url: string | null = null;
    fetch(`/api/receipts/${encodeURIComponent(purchaseId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const noHeader = res.headers.get('X-Receipt-No');
        const no = noHeader ? Number(noHeader) : null;
        const blob = await res.blob();
        if (!live) return;
        const f = new File([blob], `${receiptNumber(no || 1)}.png`, { type: 'image/png' });
        url = URL.createObjectURL(blob);
        setReceiptNo(no);
        setFile(f);
        setPreview(url);
      })
      .catch(() => live && setLoadError(true));

    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [purchaseId]);

  async function copyImage() {
    if (!file) return;
    setError(null);
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setError("Couldn't copy the image directly to your clipboard. Use Download instead.");
    }
  }

  function download() {
    if (!preview || !file) return;
    const a = document.createElement('a');
    a.href = preview;
    a.download = file.name;
    a.click();
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex max-h-[50vh] justify-center overflow-y-auto rounded-xl border border-line bg-surface-2 p-2">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt={`Receipt ${receiptNo ? receiptNumber(receiptNo) : ''} for ${customerName}`}
            className="h-auto w-full max-w-sm rounded-lg shadow-sm"
          />
        ) : (
          <p className="py-20 text-sm text-fg-3">
            {loadError ? "Couldn't generate receipt. Please try again." : 'Generating official receipt…'}
          </p>
        )}
      </div>

      {copied && (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-xs font-medium text-success flex items-center gap-1.5">
          <Check size={14} /> Receipt copied to clipboard!
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between border-t border-line pt-3 mt-1">
        <span className="text-xs text-fg-3">
          {receiptNo ? receiptNumber(receiptNo) : 'Receipt'} · Megatrons Workstation
        </span>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={copyImage} disabled={!file} className="gap-1.5">
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button variant="default" size="sm" onClick={download} disabled={!file} className="gap-1.5">
            <Download className="w-3.5 h-3.5" />
            Download
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CustomerReceiptButton({
  purchaseId,
  className,
  variant = 'secondary',
  size = 'sm',
}: {
  purchaseId: string;
  customerName?: string;
  className?: string;
  variant?: 'default' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'default' | 'lg' | 'icon';
}) {
  const { openReceipt } = useCart();

  return (
    <Button
      variant={variant}
      size={size}
      onClick={(e) => {
        e.stopPropagation();
        openReceipt(purchaseId);
      }}
      className={className}
    >
      <ReceiptText className="w-3.5 h-3.5 mr-1.5" />
      Receipt
    </Button>
  );
}
