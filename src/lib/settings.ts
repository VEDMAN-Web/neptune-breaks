/** Platform rules. Andrew can change these later from the admin panel; for now they come from env. */
const num = (v: string | undefined, d: number) => (v && /^\d+$/.test(v) ? Number(v) : d);

export const settings = {
  shippingPerShowCents: num(process.env.SHIPPING_PER_SHOW_CENTS, 600),
  newAccountLimitCents: num(process.env.NEW_ACCOUNT_LIMIT_CENTS, 50_000),
  payWithinHours: 24,
  /** Platform fee percent. Not decided yet, so 0 until Andrew sets it in the admin panel. */
  feePercent: num(process.env.PLATFORM_FEE_PERCENT, 0),
  /** Days after delivery before a seller's money is released (time for buyers to report problems). */
  payoutHoldDays: num(process.env.PAYOUT_HOLD_DAYS, 3),
  minAge: 18,
};
