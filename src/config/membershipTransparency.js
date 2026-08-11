/**
 * Wani Connect membership transparency — single source of truth.
 * Cost amounts stay null until real operating numbers are available.
 * Do not invent figures in the UI; show "To be updated" when null.
 */

export const MEMBERSHIP_PRICE_INR = 299;
export const MEMBERSHIP_PERIOD = 'year';

/** ISO date when paid membership is planned to begin (display: March 2027). */
export const MEMBERSHIP_STARTS_AT = '2027-03-01';

/** Categories shown on the “where it goes” label (no fake ₹ splits). */
export const MEMBERSHIP_SUPPORT_CATEGORIES = [
  { id: 'infrastructure' },
  { id: 'storage' },
  { id: 'security' },
  { id: 'communication' },
  { id: 'maintenance' },
  { id: 'development' },
];

/** What membership deliberately does not buy. */
export const MEMBERSHIP_DOES_NOT_BUY = [
  'visibility',
  'priority',
  'contacts',
  'interests',
  'matching',
  'specialTreatment',
];

/**
 * Expandable “see the numbers” rows.
 * Set `amountInr` (number) when you have a real monthly/annual figure.
 * Leave null to show the pending label from i18n.
 */
export const MEMBERSHIP_COST_ROWS = [
  { id: 'infrastructure', amountInr: null },
  { id: 'communication', amountInr: null },
  { id: 'storage', amountInr: null },
  { id: 'security', amountInr: null },
  { id: 'operatingTotal', amountInr: null },
  { id: 'activeMembers', amountInr: null, isCount: true },
  { id: 'costPerMember', amountInr: null },
];

export function formatMembershipPrice(amount = MEMBERSHIP_PRICE_INR) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function isMembershipPaidPeriodActive(now = new Date()) {
  const start = new Date(`${MEMBERSHIP_STARTS_AT}T00:00:00+05:30`);
  return now.getTime() >= start.getTime();
}
