import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { currentUser } from '@/lib/auth';
import { cols, ObjectId } from '@/lib/db';
import { usd } from '@/lib/money';
import { cartView } from '@/server/shop';
import { pageMeta } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { CartView } from '@/components/v3/cart/CartView';
import { W } from '@/components/v3/ui';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> { return pageMeta('cart', '/cart', { title: 'Cart', noindex: true }); }

export default async function Cart() {
  const u = await currentUser();
  if (!u) redirect('/join?next=/cart');
  const c = await cols();
  const view = await cartView(u);
  const inCart = new Set((u.cart ?? []).map((x) => String(x.listingId)));
  const sellerIds = view.groups.map((g) => g.sellerId);
  // Suggest cards from the same sellers first, so they ride in the same box.
  const recs = (await c.listings.find({ status: 'active', ...(sellerIds.length ? { sellerId: { $in: sellerIds.map((s) => new ObjectId(s)) } } : {}) }).sort({ createdAt: -1 }).limit(12).toArray())
    .filter((l) => !inCart.has(String(l._id)) && !u.sellerId?.equals(l.sellerId)).slice(0, 4)
    .map((l) => ({ id: String(l._id), slug: l.slug, title: l.title, price: usd(l.priceCents, { cents: false }), img: l.photos?.[0] ?? null, art: l.art }));
  const wins = await c.items.find({ winnerId: u._id, orderId: null, status: 'sold' }).project<{ name: string }>({ name: 1 }).limit(4).toArray();
  const liveWins = wins.length ? `${wins.map((w) => w.name).join(' and ')} ${wins.length === 1 ? 'is' : 'are'} charged when the show ends, in the same box.` : null;
  return (
    <Shell page="cart">
      <div style={{ ...W, paddingTop: 24 }}>
        <CartView groups={view.groups} totalCents={view.totalCents} count={view.count} card={u.card ? `${u.card.brand} ending ${u.card.last4}` : null} recs={recs} liveWins={liveWins} />
      </div>
    </Shell>
  );
}
