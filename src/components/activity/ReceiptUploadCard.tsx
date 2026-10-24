'use client';

import { useId, useState } from 'react';
import { CheckCircle, Clock4, Loader2, MessageCircle, Upload, XCircle } from 'lucide-react';
import { ApiError, postFormWithProgress } from '@/lib/api';
import { errorMessage, formatKobo } from '@/lib/helpers';
import { whatsappLink } from '@/lib/contact';
import { useOnline } from '@/lib/device';
import { asReceiptFile, formatFileSize, RECEIPT_ACCEPT, RECEIPT_LIMITS, receiptFileError } from '@/lib/receipts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/state';
import type { ApiPurchase } from '@/types/api';

type ReceiptOrderStatus = 'REJECTED' | 'AWAITING_RECEIPT' | 'PENDING_VERIFICATION';

/** One order (purchases sharing a payment reference) whose receipt the customer can still act on. */
export interface ReceiptOrder {
  key: string;
  purchaseId: string;
  paymentReference: string;
  titles: string[];
  amountKobo: number;
  status: ReceiptOrderStatus;
  rejectionReason: string | null;
}

/** Groups purchases into orders that need a receipt (rejected or never sent) or have one under review. */
export function receiptOrders(purchases: ApiPurchase[]): ReceiptOrder[] {
  const orders = new Map<string, ReceiptOrder>();
  for (const p of purchases) {
    if (p.status !== 'REJECTED' && p.status !== 'AWAITING_RECEIPT' && p.status !== 'PENDING_VERIFICATION') continue;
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

const BADGE: Record<ReceiptOrderStatus, { label: string; variant: 'destructive' | 'secondary' | 'warning' }> = {
  REJECTED: { label: 'Rejected', variant: 'destructive' },
  AWAITING_RECEIPT: { label: 'Awaiting Receipt', variant: 'secondary' },
  PENDING_VERIFICATION: { label: 'Under Review', variant: 'warning' },
};

export function ReceiptUploadCard({ order, onUploaded }: { order: ReceiptOrder; onUploaded: () => void }) {
  const inputId = useId();
  const online = useOnline();
  const [file, setFile] = useState<File | null>(null);
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A rejected order the API won't take a new receipt for: the customer has to talk to the team.
  const [closed, setClosed] = useState(false);
  // Under review: replacing the receipt is tucked away until asked for.
  const [replacing, setReplacing] = useState(false);
  const rejected = order.status === 'REJECTED';
  const underReview = order.status === 'PENDING_VERIFICATION';
  const isSubmitting = progress !== null;
  const failed = Boolean(error) && Boolean(file);

  const chooseFile = () => document.getElementById(inputId)?.click();

  const handleFileChosen = async (chosen: File) => {
    setChecking(true);
    setError(null);
    const problem = await receiptFileError(chosen);
    setChecking(false);
    setError(problem);
    setFile(problem ? null : chosen);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setProgress(0);
    setError(null);
    try {
      // The receipt covers every item bought under this payment reference.
      const formData = new FormData();
      formData.append('receipt', asReceiptFile(file));
      await postFormWithProgress(`/purchases/${order.purchaseId}/receipts`, formData, setProgress);
      setFile(null);
      setReplacing(false);
      onUploaded();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_STATE' && rejected) {
        setClosed(true);
        setFile(null);
      } else {
        setError(errorMessage(err, 'Could not send your receipt. Please try again.'));
      }
    } finally {
      setProgress(null);
    }
  };

  const badge = BADGE[order.status];
  const showUpload = !closed && (!underReview || replacing);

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
          <Badge variant={badge.variant}>{badge.label}</Badge>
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

        {underReview && (
          <div className="flex items-start gap-2.5 rounded-xl bg-warning-soft p-3">
            <Clock4 className="w-4 h-4 mt-0.5 shrink-0 text-warning" aria-hidden />
            <p className="text-[13px] leading-relaxed text-fg-2">
              We&apos;re checking your payment. You&apos;ll get a notification as soon as it&apos;s verified.
            </p>
          </div>
        )}

        {closed && (
          <div role="alert" className="space-y-2.5 rounded-xl border border-line bg-surface-2 p-3">
            <p className="text-[13px] leading-relaxed text-fg-2">
              <span className="font-semibold text-fg">This order can&apos;t take a new receipt.</span> Message us with your payment
              reference and we&apos;ll sort it out with you.
            </p>
            <Button asChild variant="secondary" size="sm" className="w-full">
              <a
                href={whatsappLink(`Hi, my payment for order ${order.paymentReference} was rejected and I'd like to send a new receipt.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle /> Message Us on WhatsApp
              </a>
            </Button>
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

        {underReview && !replacing && (
          <button
            type="button"
            onClick={() => setReplacing(true)}
            className="-my-1 inline-flex min-h-9 items-center text-xs font-semibold text-accent-fg hover:underline underline-offset-2 touch:min-h-11"
          >
            Sent the wrong receipt? Upload a new one
          </button>
        )}

        {showUpload && file && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 p-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle className="w-4 h-4 shrink-0 text-success" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-fg truncate">{file.name}</p>
                  <p className="text-xs text-fg-3">{formatFileSize(file.size)} &bull; {failed ? 'Not sent yet' : 'Ready to submit'}</p>
                </div>
              </div>
              <Button size="sm" variant="ghost" className="shrink-0" onClick={chooseFile} disabled={isSubmitting}>
                Change
              </Button>
            </div>
            {isSubmitting ? (
              <ProgressBar value={progress} label={progress >= 1 ? 'Saving receipt...' : 'Uploading receipt'} />
            ) : (
              <Button className="w-full" onClick={handleSubmit} disabled={!online}>
                {failed ? 'Try Again' : 'Submit Receipt'}
              </Button>
            )}
            {!online && <p className="text-xs text-fg-3 text-center">You&apos;re offline. Reconnect to send your receipt.</p>}
          </div>
        )}

        {showUpload && !file && (
          <div className="space-y-1.5">
            <Button variant="secondary" className="w-full" onClick={chooseFile} disabled={checking}>
              {checking ? <Loader2 className="animate-spin" /> : <Upload />}
              {checking ? 'Checking File...' : rejected ? 'Re-upload Receipt' : underReview ? 'Upload New Receipt' : 'Upload Receipt'}
            </Button>
            <p className="text-center text-xs text-fg-3">{RECEIPT_LIMITS}</p>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-danger text-center">
            {failed ? `Upload failed: ${error}` : error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
