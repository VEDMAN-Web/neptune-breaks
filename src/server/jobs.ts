import { cols } from '@/lib/db';
import { notify } from './notify';
import { releasePayouts } from './seller';

/** Background chores, run every few minutes by server.ts. */
export async function runJobs(now = new Date()) {
  const c = await cols();
  // Wins not paid within 24 hours are released.
  for (const o of await c.orders.find({ status: 'payment_failed', payDueAt: { $lte: now } }).toArray()) {
    const r = await c.orders.updateOne({ _id: o._id, status: 'payment_failed' }, { $set: { status: 'canceled' } });
    if (!r.modifiedCount) continue;
    void notify([o.buyerId], { kind: 'payment_failed', title: `${o.number} was released`, body: 'The 24 hours to pay passed, so these wins went back to the seller.', href: '/wins' });
    const sellerUsers = await c.users.find({ sellerId: o.sellerId }).project<{ _id: import('mongodb').ObjectId }>({ _id: 1 }).toArray();
    void notify(sellerUsers.map((u) => u._id), { kind: 'seller', title: `${o.number} was not paid`, body: 'The buyer did not pay within 24 hours. Do not ship it.', href: '/studio/orders' });
  }
  // Problem reports the seller ignored for 2 days go to an admin.
  const late = await c.cases.find({ status: 'open', replyBy: { $lte: now } }).toArray();
  if (late.length) {
    const admins = await c.users.find({ role: 'admin' }).project<{ _id: import('mongodb').ObjectId }>({ _id: 1 }).toArray();
    for (const k of late) {
      const r = await c.cases.updateOne({ _id: k._id, status: 'open', escalated: { $ne: true } }, { $set: { escalated: true } });
      if (r.modifiedCount) void notify(admins.map((a) => a._id), { kind: 'case', title: 'A seller did not answer in 2 days', body: 'A buyer’s problem report needs you.', href: '/admin/cases' });
    }
  }
  await releasePayouts(now);
}
