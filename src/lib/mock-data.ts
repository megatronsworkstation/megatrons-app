import type { Plan, CustomerSubscription, Transaction, CustomerGoal, SessionLog } from '@/types';

// ─── Plans Catalog ───────────────────────────────────────────────
export const MOCK_PLANS: Plan[] = [
  {
    id: 'plan_hourly_4',
    name: '4-Hour Flex',
    type: 'hourly',
    priceKobo: 200000, // ₦2,000
    durationUnits: 4,
    description: 'Perfect for quick work sessions—drop in, lock in, and ship.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets'],
    discountPercentage: 30,
    isActive: true,
  },
  {
    id: 'plan_hourly_8',
    name: '8-Hour Power',
    type: 'hourly',
    priceKobo: 350000, // ₦3,500
    durationUnits: 8,
    description: 'A full workday of uninterrupted focus with all amenities included.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access'],
    discountPercentage: 30,
    isActive: true,
  },
  {
    id: 'plan_daily_1',
    name: 'Daily Unlimited',
    type: 'daily',
    priceKobo: 500000, // ₦5,000
    durationUnits: 1,
    description: 'Unlimited access for a full day. Come early, leave late.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access', 'Meeting Room (1hr)'],
    discountPercentage: 30,
    isActive: true,
  },
  {
    id: 'plan_daily_5',
    name: '5-Day Sprint',
    type: 'daily',
    priceKobo: 2000000, // ₦20,000
    durationUnits: 5,
    description: 'A full work week to crush your goals with a dedicated desk.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access', 'Meeting Room (2hr)', 'Priority Seating'],
    discountPercentage: 30,
    isActive: true,
  },
  {
    id: 'plan_monthly_20',
    name: 'Monthly Resident',
    type: 'monthly',
    priceKobo: 6000000, // ₦60,000
    durationUnits: 20,
    description: '20 days of premium access. Your home base for the month.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access', 'Meeting Room (5hr)', 'Priority Seating', 'Community Events', 'Mail Handling'],
    discountPercentage: 30,
    isActive: true,
  },
  {
    id: 'plan_monthly_unlimited',
    name: 'Monthly Unlimited',
    type: 'monthly',
    priceKobo: 10000000, // ₦100,000
    durationUnits: 30,
    description: 'Unlimited access, every day of the month. The ultimate commitment.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access', 'Meeting Room (Unlimited)', 'Priority Seating', 'Community Events', 'Mail Handling', 'Guest Passes (2)'],
    discountPercentage: 30,
    isActive: true,
  },
];

// ─── Active Subscription ─────────────────────────────────────────
export const MOCK_SUBSCRIPTION: CustomerSubscription = {
  id: 'sub_001',
  userId: 'usr_dev_001',
  planId: 'plan_monthly_20',
  plan: MOCK_PLANS[4], // Monthly Resident
  unitsTotal: 20,
  unitsRemaining: 14,
  status: 'active',
  firstUsedAt: '2026-09-22T08:30:00Z',
  expiresAt: '2026-10-22T23:59:59Z',
  createdAt: '2026-09-20T14:00:00Z',
};

// ─── Transactions ────────────────────────────────────────────────
export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'txn_001',
    userId: 'usr_dev_001',
    planId: 'plan_monthly_20',
    amountKobo: 4200000, // ₦42,000 (after 30% discount)
    paymentMethod: 'bank_transfer',
    reference: 'MGT-2026-09-001',
    receiptImageUrl: '/receipts/receipt_001.jpg',
    status: 'successful',
    createdAt: '2026-09-20T14:15:00Z',
  },
  {
    id: 'txn_002',
    userId: 'usr_dev_001',
    planId: 'plan_daily_1',
    amountKobo: 350000, // ₦3,500 (after 30% discount)
    paymentMethod: 'bank_transfer',
    reference: 'MGT-2026-08-015',
    receiptImageUrl: '/receipts/receipt_002.jpg',
    status: 'successful',
    createdAt: '2026-08-15T09:00:00Z',
  },
  {
    id: 'txn_003',
    userId: 'usr_dev_001',
    planId: 'plan_hourly_4',
    amountKobo: 140000, // ₦1,400 (after 30% discount)
    paymentMethod: 'cash',
    reference: 'MGT-2026-07-022',
    status: 'successful',
    createdAt: '2026-07-22T11:30:00Z',
  },
];

// ─── Session Logs ────────────────────────────────────────────────
export const MOCK_SESSION_LOGS: SessionLog[] = [
  {
    id: 'sess_001',
    userId: 'usr_dev_001',
    checkInTime: '2026-10-01T08:15:00Z',
    unitsConsumed: 0,
    status: 'ongoing',
  },
  {
    id: 'sess_002',
    userId: 'usr_dev_001',
    checkInTime: '2026-09-30T09:00:00Z',
    checkOutTime: '2026-09-30T17:30:00Z',
    unitsConsumed: 1,
    status: 'completed',
  },
  {
    id: 'sess_003',
    userId: 'usr_dev_001',
    checkInTime: '2026-09-29T10:00:00Z',
    checkOutTime: '2026-09-29T16:00:00Z',
    unitsConsumed: 1,
    status: 'completed',
  },
  {
    id: 'sess_004',
    userId: 'usr_dev_001',
    checkInTime: '2026-09-28T08:30:00Z',
    checkOutTime: '2026-09-28T18:00:00Z',
    unitsConsumed: 1,
    status: 'completed',
  },
  {
    id: 'sess_005',
    userId: 'usr_dev_001',
    checkInTime: '2026-09-25T09:15:00Z',
    checkOutTime: '2026-09-25T15:45:00Z',
    unitsConsumed: 1,
    status: 'completed',
  },
  {
    id: 'sess_006',
    userId: 'usr_dev_001',
    checkInTime: '2026-09-24T08:00:00Z',
    checkOutTime: '2026-09-24T17:00:00Z',
    unitsConsumed: 1,
    status: 'completed',
  },
];

// ─── Goals ───────────────────────────────────────────────────────
export const MOCK_GOALS: CustomerGoal[] = [
  {
    id: 'goal_001',
    userId: 'usr_dev_001',
    subscriptionId: 'sub_001',
    goalStatement: 'Deploy v1 of e-commerce portfolio',
    followUpOptIn: true,
    createdAt: '2026-09-20T14:15:00Z',
  },
  {
    id: 'goal_002',
    userId: 'usr_dev_001',
    goalStatement: 'Complete React certification prep',
    followUpOptIn: false,
    createdAt: '2026-08-15T09:00:00Z',
  },
  {
    id: 'goal_003',
    userId: 'usr_dev_001',
    goalStatement: 'Build landing page for freelance client',
    followUpOptIn: true,
    createdAt: '2026-07-22T11:30:00Z',
  },
];

// ─── Workstation Bank Details ────────────────────────────────────
export const BANK_DETAILS = {
  bankName: 'First Bank of Nigeria',
  accountNumber: '3012345678',
  accountName: "Megatron's Workstation",
};

// ─── Quick Stats ─────────────────────────────────────────────────
export const MOCK_STATS = {
  totalVisits: 47,
  totalHoursLogged: 312,
  currentStreak: 4,
  longestStreak: 12,
};
