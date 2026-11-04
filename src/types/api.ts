/** Shapes of the megatrons-api (/v1) responses this app reads. Only the fields used here are listed. */

export interface Page<T> {
  items: T[];
  nextCursor?: string | null;
}

export interface ApiPlan {
  id: string;
  title: string;
  icon?: string;
  type?: 'BASIC' | 'VIP' | 'CONFERENCE' | 'ADDON';
  priceKobo: number;
  durationValue?: number;
  durationUnit?: string;
  perks?: unknown;
  accessSummary?: string;
}

/** The plan as it was when it was bought (purchases and sessions keep a copy). */
export interface PlanSnapshot {
  icon?: string;
  title?: string;
  name?: string;
  durationValue?: number;
  durationUnit?: string;
}

export interface ApiPurchase {
  id: string;
  status: string;
  plan?: PlanSnapshot;
  planSnapshot?: PlanSnapshot;
  paymentReference?: string;
  expectedAmountKobo?: number;
  rejectionReason?: string | null;
  usageSessionId?: string | null;
  sessionStatus?: string | null;
  /** Whether the API will take a (new) receipt for this purchase. Older API versions don't send it. */
  canUploadReceipt?: boolean;
  createdAt: string;
}

export interface UsageSession {
  id: string;
  status: string;
  effectiveStatus?: string;
  plan?: PlanSnapshot;
  planSnapshot?: PlanSnapshot;
  purchaseSessionId?: string;
  purchaseId?: string;
  progress?: {
    daysUsed?: number;
    daysTotal?: number;
    daysRemaining?: number;
    attendingToday?: boolean;
  };
  daysUsed?: number;
  startedAt?: string | null;
  startBusinessDate?: string | null;
  checkedInAt?: string | null;
  createdAt?: string;
  expiresAt?: string | null;
  currentAccessEndsAt?: string | null;
  todayClosingAt?: string | null;
}

export interface ActiveSessionResponse {
  session: UsageSession | null;
  todayCheckIn?: { checkedInAt?: string | null } | null;
}

export interface BusinessInfo {
  today?: { closesAt?: string | null };
  paymentDestination?: { bankName: string; accountName: string; accountNumber: string } | null;
}

/** Payload of a customer realtime event (PURCHASE_VERIFIED, PURCHASE_REJECTED, SESSION_*). */
export interface RealtimeEvent {
  purchaseId?: string;
  paymentReference?: string;
  planTitle?: string;
  reason?: string;
  [key: string]: unknown;
}
