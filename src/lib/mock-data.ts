import type { Plan, CustomerSubscription, Transaction, CustomerGoal, SessionLog } from '@/types';

// ─── Plans Catalog ───────────────────────────────────────────────
export const MOCK_PLANS: Plan[] = [
  // Basic Plans
  {
    id: 'basic_1_hour',
    name: '1-Hour Flex',
    type: 'basic',
    priceKobo: 100000, // ₦1,000
    durationUnits: 1,
    durationLabel: '1 Hour',
    description: 'Perfect for quick work sessions—drop in, lock in, and ship.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'basic_4_hours',
    name: '4-Hour Flex',
    type: 'basic',
    priceKobo: 300000, // ₦3,000
    durationUnits: 4,
    durationLabel: '4 Hours',
    description: 'A half workday of uninterrupted focus with all amenities included.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'basic_daily',
    name: 'Daily Unlimited',
    type: 'basic',
    priceKobo: 450000, // ₦4,500
    durationUnits: 1,
    durationLabel: '1 Day',
    description: 'Unlimited access for a full day. Come early, leave late.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'basic_weekly',
    name: 'Weekly Sprint',
    type: 'basic',
    priceKobo: 2250000, // ₦22,500
    durationUnits: 7,
    durationLabel: '1 Week',
    description: 'A full work week to crush your goals with a dedicated desk.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access', 'Priority Seating'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'basic_monthly',
    name: 'Monthly Resident',
    type: 'basic',
    priceKobo: 7500000, // ₦75,000
    durationUnits: 30,
    durationLabel: '1 Month',
    description: '30 days of premium access. Your home base for the month.',
    perks: ['Starlink Internet', '24/7 Solar Power', 'Free Coffee', 'Power Outlets', 'Locker Access', 'Priority Seating', 'Community Events', 'Mail Handling'],
    discountPercentage: 0,
    isActive: true,
  },
  
  // VIP Plans (Prices doubled, no 1 hour)
  {
    id: 'vip_4_hours',
    name: 'VIP 4-Hour Flex',
    type: 'vip',
    priceKobo: 600000, // ₦6,000
    durationUnits: 4,
    durationLabel: '4 Hours',
    description: 'A half workday in the premium VIP lounge.',
    perks: ['VIP Lounge Access', 'Starlink Internet', '24/7 Solar Power', 'Premium Coffee & Snacks', 'Power Outlets', 'Ergonomic Setup'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'vip_daily',
    name: 'VIP Daily Unlimited',
    type: 'vip',
    priceKobo: 900000, // ₦9,000
    durationUnits: 1,
    durationLabel: '1 Day',
    description: 'Unlimited VIP access for a full day.',
    perks: ['VIP Lounge Access', 'Starlink Internet', '24/7 Solar Power', 'Premium Coffee & Snacks', 'Power Outlets', 'Ergonomic Setup', 'Private Call Booth'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'vip_weekly',
    name: 'VIP Weekly Sprint',
    type: 'vip',
    priceKobo: 4500000, // ₦45,000
    durationUnits: 7,
    durationLabel: '1 Week',
    description: 'A full work week in the VIP lounge.',
    perks: ['VIP Lounge Access', 'Starlink Internet', '24/7 Solar Power', 'Premium Coffee & Snacks', 'Power Outlets', 'Ergonomic Setup', 'Private Call Booth', 'Dedicated Support'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'vip_monthly',
    name: 'VIP Monthly Resident',
    type: 'vip',
    priceKobo: 15000000, // ₦150,000
    durationUnits: 30,
    durationLabel: '1 Month',
    description: '30 days of VIP premium access. The ultimate workstation experience.',
    perks: ['VIP Lounge Access', 'Starlink Internet', '24/7 Solar Power', 'Premium Coffee & Snacks', 'Power Outlets', 'Ergonomic Setup', 'Private Call Booth', 'Dedicated Support', 'Meeting Room (10hr)'],
    discountPercentage: 0,
    isActive: true,
  },

  // Extras
  {
    id: 'extra_conf_30',
    name: '30-Capacity Conference Hall',
    type: 'extras',
    priceKobo: 5000000, // ₦50,000
    durationUnits: 1,
    durationLabel: 'Per Event',
    description: 'Perfect for mid-sized meetups, workshops, and team offsites.',
    perks: ['Projector & Screen', 'PA System', 'Whiteboard', 'Air Conditioning', 'High-Speed Wi-Fi', 'Coffee Station'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'extra_conf_50',
    name: '50-Capacity Conference Hall',
    type: 'extras',
    priceKobo: 10000000, // ₦100,000
    durationUnits: 1,
    durationLabel: 'Per Event',
    description: 'Large space for major events, seminars, and corporate trainings.',
    perks: ['Dual Projectors', 'Advanced PA System', 'Multiple Whiteboards', 'Air Conditioning', 'High-Speed Wi-Fi', 'Premium Coffee Station', 'Catering Area'],
    discountPercentage: 0,
    isActive: true,
  },
  {
    id: 'extra_custom',
    name: 'Custom Package',
    type: 'extras',
    priceKobo: 0, // ₦0
    durationUnits: 0,
    durationLabel: 'Custom',
    description: 'Reach out to us directly to create a customized plan tailored perfectly to your specific requirements.',
    perks: ['Dedicated Account Manager', 'Customized Layout', 'Flexible Scheduling', 'Volume Discounts'],
    discountPercentage: 0,
    isActive: true,
  },
];

// ─── Active Subscription ─────────────────────────────────────────
export const MOCK_SUBSCRIPTION: CustomerSubscription = {
  id: 'sub_001',
  userId: 'usr_dev_001',
  planId: 'basic_monthly',
  plan: MOCK_PLANS[4], // Monthly Resident
  unitsTotal: 30,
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
    planId: 'basic_monthly',
    amountKobo: 7500000, 
    paymentMethod: 'bank_transfer',
    reference: 'MGT-2026-09-001',
    receiptImageUrl: '/receipts/receipt_001.jpg',
    status: 'successful',
    createdAt: '2026-09-20T14:15:00Z',
  },
  {
    id: 'txn_002',
    userId: 'usr_dev_001',
    planId: 'basic_daily',
    amountKobo: 450000, 
    paymentMethod: 'bank_transfer',
    reference: 'MGT-2026-08-015',
    receiptImageUrl: '/receipts/receipt_002.jpg',
    status: 'successful',
    createdAt: '2026-08-15T09:00:00Z',
  },
  {
    id: 'txn_003',
    userId: 'usr_dev_001',
    planId: 'basic_4_hours',
    amountKobo: 300000, 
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
