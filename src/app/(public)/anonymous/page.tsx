'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, Link2, RotateCcw, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, fetchApi } from '@/lib/api';
import { cn } from '@/lib/utils';

const MAX_CHARS = 150;
const NEAR_LIMIT_CHARS = 135;
const MAX_PARTS = 3;
const CHAIN_STORAGE_KEY = 'mg_anonymous_chain';

const ORDINALS: Record<number, string> = {
  2: 'second',
  3: 'third',
};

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
  const nearLimit = length >= NEAR_LIMIT_CHARS;
  const activeChain =
    chain !== null && chain.id !== expiredChainId && chain.partNumber < maxParts ? chain : null;
  const canChainMore = activeChain !== null;
  const continuing = sentPart === null && canChainMore && !dismissedContinue;
  const nextPartNumber = continuing && activeChain ? activeChain.partNumber + 1 : 1;
  const canAddAnotherAfterThis = nextPartNumber < maxParts;
  const nextPartWord = activeChain ? ORDINALS[activeChain.partNumber + 1] ?? `part ${activeChain.partNumber + 1}` : 'second';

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

  return (
    <div
      className="fixed inset-0 flex w-full flex-col items-center justify-start overflow-hidden overscroll-none px-4 pt-[max(env(safe-area-inset-top),5.5rem)] pb-[calc(env(safe-area-inset-bottom)+5rem)] sm:justify-center sm:py-10"
      style={{ backgroundColor: '#002B1A' }}
    >
      {/* Subtle forest green grid with gentle pulsing waves along the lines */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(170, 255, 126, 0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(170, 255, 126, 0.065) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div
        aria-hidden
        className="anon-grid-pulse pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(170, 255, 126, 0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(170, 255, 126, 0.28) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          WebkitMaskImage:
            'linear-gradient(125deg, transparent 20%, rgba(0, 0, 0, 0.9) 50%, transparent 80%)',
          maskImage:
            'linear-gradient(125deg, transparent 20%, rgba(0, 0, 0, 0.9) 50%, transparent 80%)',
          WebkitMaskSize: '260% 260%',
          maskSize: '260% 260%',
        }}
      />
      <style>{`
        @keyframes anonGridPulse {
          0% {
            -webkit-mask-position: 0% 0%;
            mask-position: 0% 0%;
            opacity: 0.35;
          }
          50% {
            -webkit-mask-position: 100% 100%;
            mask-position: 100% 100%;
            opacity: 0.7;
          }
          100% {
            -webkit-mask-position: 0% 0%;
            mask-position: 0% 0%;
            opacity: 0.35;
          }
        }
        .anon-grid-pulse {
          animation: anonGridPulse 9s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .anon-grid-pulse {
            animation: none;
            opacity: 0.25;
          }
        }
      `}</style>

      <Card className="relative z-10 w-full max-w-lg shadow-xl">
        {sentPart === null ? (
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Leave an Anonymous Note</CardTitle>
            {continuing && activeChain ? (
              <div className="flex items-center justify-center gap-2">
                <CardDescription>
                  Add a continuation to your previous message
                </CardDescription>
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
                  aria-label="Cancel continuing previous message"
                  title="Cancel continuation"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </div>
            ) : (
              <CardDescription>
                We&apos;d appreciate suggestions and feedback on our services and co-working space.
              </CardDescription>
            )}
          </CardHeader>
        ) : null}

        <CardContent className={cn(sentPart !== null && 'pt-6')}>
          {sentPart !== null ? (
            <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
              <div className="grid size-12 place-items-center rounded-full bg-accent/20 text-accent-fg">
                <Check className="size-6" aria-hidden />
              </div>
              <div className="space-y-1.5">
                <p className="font-display text-lg font-semibold text-fg">
                  Thank you for your feedback and anonymous suggestion.
                </p>
                {canChainMore && activeChain ? (
                  <div className="text-sm text-fg-2">
                    <p>Have more to say?</p>
                    <p>You can add a {nextPartWord} part to your message if you want to.</p>
                  </div>
                ) : null}
              </div>
              <div className="flex w-full flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
                {canChainMore && activeChain ? (
                  <Button type="button" onClick={handleContinue}>
                    <Link2 className="size-4" aria-hidden />
                    Continue ({activeChain.partNumber + 1}/{maxParts})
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
              <div className="space-y-2">
                <Textarea
                  aria-label="Anonymous suggestion"
                  value={message}
                  onChange={(event) => setMessage(event.target.value.slice(0, MAX_CHARS))}
                  maxLength={MAX_CHARS}
                  rows={5}
                  placeholder={
                    continuing && activeChain
                      ? 'Continue your message…'
                      : 'Write your question or suggestion…'
                  }
                  className="min-h-[140px] leading-relaxed"
                  autoFocus
                />
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className={cn('text-fg-3', nearLimit && canAddAnotherAfterThis ? 'text-fg-2' : '')}>
                    {nearLimit && canAddAnotherAfterThis
                      ? 'Need more room? You can add an extra part to this same message after sending.'
                      : ''}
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
                  : continuing && activeChain
                    ? `Send Part ${nextPartNumber}`
                    : 'Send'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
