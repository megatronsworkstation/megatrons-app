'use client';

import { useId, useState } from 'react';
import { CheckCircle, Loader2, Upload, XCircle } from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { errorMessage, formatKobo } from '@/lib/helpers';
import { formatFileSize, RECEIPT_ACCEPT, receiptFileError } from '@/lib/receipts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { ApiPurchase } from '@/types/api';

/** One order (purchases sharing a payment reference) that still needs a receipt from the customer. */
export interface ReceiptOrder {
  key: string;
  purchaseId: string;
  paymentReference: string;
  titles: string[];
  amountKobo: number;
  status: 'REJECTED' | 'AWAITING_RECEIPT';
  rejectionReason: string | null;
}

/** Groups purchases into orders that are waiting on a receipt: rejected, or never sent one. */
export function ordersNeedingReceipt(purchases: ApiPurchase[]): ReceiptOrder[] {
  const orders = new Map<string, ReceiptOrder>();
  for (const p of purchases) {
    if (p.status !== 'REJECTED' && p.status !== 'AWAITING_RECEIPT') continue;
    const key = `${p.status}:${p.paymentReference || p.id}`;
    const title = p.plan?.title || 'Workspace Pass';
    const existing = orders.get(key);
    if (existing) {
      existing.titles.push(title);
      existing.amountKobo += p.expectedAmountKobo || 0;
    } else {
      orders.set(key, {
        key,
        purchaseId: p.id,
        paymentReference: p.paymentReference || '',
        titles: [title],
        amountKobo: p.expectedAmountKobo || 0,
        status: p.status,
        rejectionReason: p.rejectionReason ?? null,
      });
    }
  }
  return [...orders.values()];
}

export function ReceiptUploadCard({ order, onUploaded }: { order: ReceiptOrder; onUploaded: () => void }) {
  const inputId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rejected = order.status === 'REJECTED';

  const chooseFile = () => document.getElementById(inputId)?.click();

  const handleFileChosen = (chosen: File) => {
    const problem = receiptFileError(chosen);
    setError(problem);
    setFile(problem ? null : chosen);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setIsSubmitting(true);
    setError(null);
    try {
      // The receipt covers every item bought under this payment reference.
      const formData = new FormData();
      formData.append('file', file);
      await fetchApi(`/purchases/${order.purchaseId}/receipts`, { method: 'POST', body: formData });
      setFile(null);
      onUploaded();
    } catch (err) {
      setError(errorMessage(err, 'Could not send your receipt. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-semibold text-fg truncate">{order.titles.join(', ')}</p>
            <p className="text-xs text-fg-2 mt-0.5 truncate">
              <span className="font-mono text-fg">{formatKobo(order.amountKobo)}</span>
              {order.paymentReference ? <> · Ref: <span className="font-mono">{order.paymentReference}</span></> : null}
            </p>
          </div>
          <Badge variant={rejected ? 'destructive' : 'secondary'}>{rejected ? 'Rejected' : 'Awaiting Receipt'}</Badge>
        </div>

        {rejected && (
          <div className="flex items-start gap-2.5 rounded-xl bg-danger-soft p-3">
            <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-danger" aria-hidden />
            <p className="text-[13px] leading-relaxed text-fg-2">
              <span className="font-semibold text-fg">Reason: </span>
              {order.rejectionReason || 'Verification failed'}
            </p>
          </div>
        )}

        <input
          id={inputId}
          type="file"
          accept={RECEIPT_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            if (chosen) handleFileChosen(chosen);
            e.target.value = '';
          }}
        />

        {file ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 p-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle className="w-4 h-4 shrink-0 text-success" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-fg truncate">{file.name}</p>
                  <p className="text-xs text-fg-3">{formatFileSize(file.size)} &bull; Ready to submit</p>
                </div>
              </div>
              <Button size="sm" variant="ghost" className="shrink-0" onClick={chooseFile} disabled={isSubmitting}>
                Change
              </Button>
            </div>
            <Button className="w-full" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="animate-spin" /> Submitting Receipt...</> : 'Submit Receipt'}
            </Button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Button variant="secondary" className="w-full" onClick={chooseFile}>
              <Upload /> {rejected ? 'Re-upload Receipt' : 'Upload Receipt'}
            </Button>
            <p className="text-center text-xs text-fg-3">PNG, JPG or PDF, up to 4 MB</p>
          </div>
        )}

        {error && <p className="text-sm text-danger text-center">{error}</p>}
      </CardContent>
    </Card>
  );
}
