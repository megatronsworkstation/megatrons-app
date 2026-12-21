'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, Link2, RotateCcw, Send, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, fetchApi } from '@/lib/api';
import { cn } from '@/lib/utils';

const MAX_CHARS = 500;
const MAX_PARTS = 4;
const CHAIN_STORAGE_KEY = 'mg_anonymous_chain';

type ChainState = {
  id: string;
  threadId: string;
  partNumber: number;
  chainToken: string;
  expiresAt: string;
};

type SubmitResponse = {
  id: string;
  threadId: string;
  partNumber: number;
  maxParts: number;
  chainToken: string;
  chainExpiresAt: string | null;
  createdAt: string;
};

const chainListeners = new Set<() => void>();
let cachedRawChain: string | null = null;
let cachedParsedChain: ChainState | null = null;

function subscribeChain(callback: () => void) {
  chainListeners.add(callback);
  return () => {
    chainListeners.delete(callback);
  };
}

function getChainSnapshot(): ChainState | null {
  try {
    const raw = sessionStorage.getItem(CHAIN_STORAGE_KEY);
    if (raw === cachedRawChain) return cachedParsedChain;
    cachedRawChain = raw;
    if (!raw) {
      cachedParsedChain = null;
      return null;
    }
    const parsed = JSON.parse(raw) as ChainState;
    if (!parsed?.id || !parsed?.chainToken || !parsed?.expiresAt) {
      cachedParsedChain = null;
      return null;
    }
    cachedParsedChain = parsed;
    return parsed;
  } catch {
    return null;
  }
}

function getServerChainSnapshot(): ChainState | null {
  return null;
}

function saveStoredChain(chain: ChainState | null) {
  try {
    if (!chain) {
      sessionStorage.removeItem(CHAIN_STORAGE_KEY);
      cachedRawChain = null;
      cachedParsedChain = null;
    } else {
      const raw = JSON.stringify(chain);
      sessionStorage.setItem(CHAIN_STORAGE_KEY, raw);
      cachedRawChain = raw;
      cachedParsedChain = chain;
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions).
  }
  for (const listener of chainListeners) listener();
}

export default function AnonymousPage() {
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentPart, setSentPart] = useState<number | null>(null);
  const [maxParts, setMaxParts] = useState(MAX_PARTS);
  const [dismissedContinue, setDismissedContinue] = useState(false);
  const [expiredChainId, setExpiredChainId] = useState<string | null>(null);
  const chain = useSyncExternalStore(subscribeChain, getChainSnapshot, getServerChainSnapshot);

  // Schedule expiry in an effect callback so render never calls Date.now().
  useEffect(() => {
    if (!chain) return;
    const msLeft = new Date(chain.expiresAt).getTime() - Date.now();
    if (msLeft <= 0) {
      saveStoredChain(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setExpiredChainId(chain.id);
      saveStoredChain(null);
    }, msLeft);
    return () => window.clearTimeout(timer);
  }, [chain]);

  const length = message.length;
  const trimmedLength = message.trim().length;
  const atLimit = length >= MAX_CHARS;
  const nearLimit = length >= 450 && length < MAX_CHARS;
  const activeChain =
    chain !== null && chain.id !== expiredChainId && chain.partNumber < maxParts ? chain : null;
  const canChainMore = activeChain !== null;
  const continuing = sentPart === null && canChainMore && !dismissedContinue;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError('');

    const continueTarget =
      continuing && activeChain && Date.now() < new Date(activeChain.expiresAt).getTime()
        ? activeChain
        : null;

    try {
      const result = await fetchApi<SubmitResponse>('/anonymous', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          ...(continueTarget && {
            continueFrom: {
              id: continueTarget.id,
              chainToken: continueTarget.chainToken,
            },
          }),
        }),
      });

      setMaxParts(result.maxParts || MAX_PARTS);
      setSentPart(result.partNumber);
      setMessage('');
      setDismissedContinue(false);

      if (result.chainExpiresAt && result.partNumber < (result.maxParts || MAX_PARTS)) {
        const nextChain: ChainState = {
          id: result.id,
          threadId: result.threadId,
          partNumber: result.partNumber,
          chainToken: result.chainToken,
          expiresAt: result.chainExpiresAt,
        };
        setExpiredChainId(null);
        saveStoredChain(nextChain);
      } else {
        saveStoredChain(null);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_STATE') {
        setDismissedContinue(true);
        saveStoredChain(null);
      }
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn't send your message. Check your connection and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleContinue() {
    setSentPart(null);
    setError('');
    setDismissedContinue(false);
  }

  function handleStartNew() {
    setSentPart(null);
    setError('');
    setDismissedContinue(true);
    saveStoredChain(null);
    setMessage('');
  }

  const nextPartNumber = continuing && activeChain ? activeChain.partNumber + 1 : 1;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-lg flex-col items-center justify-center px-4 py-10">
      <Card className="w-full shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-fg-2">
            <ShieldCheck className="size-3.5 text-accent-fg" aria-hidden />
            Completely anonymous
          </div>
          <CardTitle className="text-2xl">Drop an anonymous note</CardTitle>
          <CardDescription>
            Share a question, suggestion, or honest feedback. No account or personal details are saved.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {sentPart !== null ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center" role="status">
              <div className="grid size-12 place-items-center rounded-full bg-accent/20 text-accent-fg">
                <Check className="size-6" aria-hidden />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-fg">
                  Sent anonymously
                  {sentPart > 1 ? ` · Part ${sentPart} linked` : ''}
                </h2>
                <p className="text-sm text-fg-2">
                  {canChainMore && chain
                    ? `Have more to say? You can optionally link Part ${chain.partNumber + 1} of ${maxParts} to this message within 1 hour.`
                    : sentPart >= maxParts
                      ? `You've sent all ${maxParts} linked parts of this message.`
                      : 'Thanks for sharing — your message has been received.'}
                </p>
              </div>
              <div className="flex w-full flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
                {canChainMore && chain ? (
                  <Button type="button" onClick={handleContinue}>
                    <Link2 className="size-4" aria-hidden />
                    Continue (Part {chain.partNumber + 1}/{maxParts})
                  </Button>
                ) : null}
                <Button type="button" variant={canChainMore ? 'outline' : 'default'} onClick={handleStartNew}>
                  <RotateCcw className="size-4" aria-hidden />
                  Send a new message
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {continuing && chain ? (
                <div className="flex items-center justify-between gap-2 rounded-[10px] border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-fg">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Link2 className="size-3.5 text-accent-fg" aria-hidden />
                    Continuing Part {chain.partNumber} · This will be Part {nextPartNumber} of {maxParts}
                  </span>
                  <button
                    type="button"
                    onClick={handleStartNew}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-fg-2 hover:bg-surface-2 hover:text-fg"
                    aria-label="Cancel continuing previous message"
                  >
                    <X className="size-3.5" aria-hidden />
                    Cancel
                  </button>
                </div>
              ) : null}

              <div className="space-y-2">
                <Textarea
                  aria-label="Anonymous message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value.slice(0, MAX_CHARS))}
                  maxLength={MAX_CHARS}
                  rows={6}
                  placeholder={
                    continuing && chain
                      ? `Continue your thought (Part ${nextPartNumber} of ${maxParts})…`
                      : 'Write your question, suggestion, or feedback…'
                  }
                  className="min-h-[160px] leading-relaxed"
                  autoFocus
                />
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-fg-3">
                    {atLimit && (continuing && chain ? chain.partNumber + 1 < maxParts : true)
                      ? 'Limit reached — send this now and you can link the next part right after.'
                      : `Up to ${MAX_CHARS} characters per entry. Optional chaining up to ${maxParts} parts.`}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 font-mono font-medium tabular-nums',
                      atLimit ? 'text-danger' : nearLimit ? 'text-warning' : 'text-fg-3',
                    )}
                  >
                    {length} / {MAX_CHARS}
                  </span>
                </div>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
                >
                  {error}
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={submitting || trimmedLength === 0}>
                <Send className="size-4" aria-hidden />
                {submitting
                  ? 'Sending…'
                  : continuing && chain
                    ? `Send Part ${nextPartNumber}`
                    : 'Send anonymously'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
