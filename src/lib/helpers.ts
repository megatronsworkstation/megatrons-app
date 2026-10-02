/**
 * Formats an amount in Kobo to a human-readable Naira string.
 * @example formatKobo(200000) => "₦2,000"
 * @example formatKobo(4200000) => "₦42,000"
 */
export function formatKobo(amountKobo: number): string {
  const naira = amountKobo / 100;
  return `₦${naira.toLocaleString('en-NG')}`;
}

/**
 * Calculates discounted price in Kobo.
 */
export function applyDiscount(priceKobo: number, discountPercentage: number): number {
  return Math.round(priceKobo * (1 - discountPercentage / 100));
}

/**
 * Formats duration units based on plan type.
 * @example formatPlanDuration(4, 'hourly') => "4 hours"
 * @example formatPlanDuration(20, 'monthly') => "20 days"
 */
export function formatPlanDuration(units: number, type: 'hourly' | 'daily' | 'monthly'): string {
  switch (type) {
    case 'hourly':
      return `${units} hour${units !== 1 ? 's' : ''}`;
    case 'daily':
      return `${units} day${units !== 1 ? 's' : ''}`;
    case 'monthly':
      return `${units} day${units !== 1 ? 's' : ''}`;
    default:
      return `${units} units`;
  }
}

/**
 * Gets a greeting based on the current time of day.
 */
export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
