/** Platform rules. Andrew can change these later from the admin panel; for now they come from env. */
const num = (v: string | undefined, d: number) => (v && /^\d+$/.test(v) ? Number(v) : d);

export const settings = {
  shippingPerShowCents: num(process.env.SHIPPING_PER_SHOW_CENTS, 600),
  newAccountLimitCents: num(process.env.NEW_ACCOUNT_LIMIT_CENTS, 50_000),
  payWithinHours: 24,
  minAge: 18,
};
