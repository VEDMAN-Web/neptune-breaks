import Stripe from 'stripe';
import type { Card, User } from '@/lib/db';

/**
 * Card handling. With STRIPE_SECRET_KEY set, cards are saved on Stripe's own page
 * (Checkout in setup mode) and charged off-session when a show ends — card numbers never
 * touch our server. Without a key, a fake test card is used so the flow can be tried locally.
 */
export const stripeEnabled = () => !!process.env.STRIPE_SECRET_KEY;
let client: Stripe | null = null;
const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY as string));

export function fakeCard(declines: boolean): Card {
  return { brand: 'Visa', last4: declines ? '0002' : '4242', fake: true, declines };
}

/** Returns the Stripe page URL where the buyer saves a card. */
export async function startCardSetup(user: User, returnPath: string): Promise<string> {
  const s = stripe();
  let customerId = user.card?.stripeCustomerId;
  if (!customerId) customerId = (await s.customers.create({ email: user.email, metadata: { userId: String(user._id) } })).id;
  const base = process.env.PUBLIC_URL || 'http://localhost:3000';
  const session = await s.checkout.sessions.create({
    mode: 'setup', customer: customerId, client_reference_id: String(user._id), currency: 'usd',
    success_url: `${base}/api/card/return?session_id={CHECKOUT_SESSION_ID}&next=${encodeURIComponent(returnPath)}`,
    cancel_url: `${base}${returnPath}`,
  });
  return session.url as string;
}

export async function finishCardSetup(sessionId: string): Promise<{ card: Card; userId: string | null }> {
  const s = stripe();
  const session = await s.checkout.sessions.retrieve(sessionId, { expand: ['setup_intent.payment_method'] });
  const si = session.setup_intent as Stripe.SetupIntent;
  const pm = si.payment_method as Stripe.PaymentMethod;
  const card: Card = {
    brand: pm.card?.brand ? pm.card.brand[0].toUpperCase() + pm.card.brand.slice(1) : 'Card',
    last4: pm.card?.last4 ?? '????', fake: false,
    stripeCustomerId: session.customer as string, stripePaymentMethodId: pm.id,
  };
  return { card, userId: session.client_reference_id };
}

export type ChargeResult = { ok: true; ref: string } | { ok: false; reason: string };

/** Charges a saved card. idemKey stops a retry from charging twice. */
export async function charge(card: Card | null, amountCents: number, idemKey: string, description: string): Promise<ChargeResult> {
  if (!card) return { ok: false, reason: 'No card saved' };
  if (card.fake) {
    if (stripeEnabled()) return { ok: false, reason: 'Test cards are off. Add a real card.' };
    return card.declines ? { ok: false, reason: 'Your card was declined' } : { ok: true, ref: `fake_${idemKey}` };
  }
  try {
    const pi = await stripe().paymentIntents.create({
      amount: amountCents, currency: 'usd', customer: card.stripeCustomerId, payment_method: card.stripePaymentMethodId,
      off_session: true, confirm: true, description,
    }, { idempotencyKey: idemKey });
    return pi.status === 'succeeded' ? { ok: true, ref: pi.id } : { ok: false, reason: 'Payment needs another step' };
  } catch (e) {
    const err = e as Stripe.errors.StripeError;
    return { ok: false, reason: err.code === 'card_declined' ? 'Your card was declined' : 'The payment did not go through' };
  }
}
