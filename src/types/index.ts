export type PlanType = 'basic' | 'vip' | 'extras';
export type SubscriptionStatus = 'active' | 'depleted' | 'expired';
export type TransactionStatus = 'pending' | 'successful' | 'failed';
export type PaymentMethod = 'bank_transfer' | 'cash' | 'gateway';

export interface Plan {
  id: string;
  name: string;
  type: PlanType;
  priceKobo: number;
  durationUnits?: number;
  durationLabel?: string;
  description: string;
  perks: string[];
  discountPercentage?: number;
  isActive?: boolean;
  /** From the API: the plan's lucide icon name, its kind and length, used to pick its icon. */
  icon?: string;
  apiType?: string;
  durationUnit?: string;
  durationValue?: number;
}

export interface CustomerSubscription {
  id: string;
  userId: string;
  planId: string;
  plan: Plan;
  unitsTotal: number;
  unitsRemaining: number;
  status: SubscriptionStatus;
  firstUsedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  planId: string;
  amountKobo: number;
  paymentMethod: PaymentMethod;
  reference: string;
  receiptImageUrl?: string;
  status: TransactionStatus;
  createdAt: string;
}

export interface CustomerGoal {
  id: string;
  userId: string;
  subscriptionId?: string;
  goalStatement: string;
  followUpOptIn: boolean;
  createdAt: string;
}

export interface SessionLog {
  id: string;
  userId: string;
  checkInTime: string;
  checkOutTime?: string;
  unitsConsumed: number;
  status: 'ongoing' | 'completed';
}
