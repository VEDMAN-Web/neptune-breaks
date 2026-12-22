import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { currentUser } from '@/lib/auth';
import { cols, type Order } from '@/lib/db';
import { usd } from '@/lib/money';
import { showWhen } from '@/lib/time';
import { pageMeta } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { WinsTabs, AlertsSwitch, ReminderChip, RetryPay } from '@/components/v3/wins/WinsParts';
import { W, EYEBROW, GOLD_BTN } from '@/components/v3/ui';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> { return pageMeta('wins', '/wins', { title: 'Your wins & orders', noindex: true }); }

const CARD: React.CSSProperties = { borderRadius: 18, padding: 18 };
const PILL: React.CSSProperties = { fontSize: 11.5, padding: '2px 9px', borderRadius: 99, fontWeight: 600, whiteSpace: 'nowrap' };
const OK_PILL: React.CSSProperties = { ...PILL, background: 'rgba(var(--teal-rgb),.14)', color: 'var(--teal)' };
const day = (d?: Date | null) => (d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' }) : '');
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const GRADS = ['linear-gradient(135deg,#34D8C8,#1A3F90)', 'linear-gradient(135deg,#8E7BFF,#5B45F0)', 'linear-gradient(135deg,#FF9A6B,#C2452A)', 'linear-gradient(135deg,#E8C766,#8A6416)'];

function Track({ o }: { o: Order }) {
  const f = o.fulfilment ?? 'unfulfilled';
  const stage = f === 'delivered' ? 3 : f === 'shipped' ? 2 : f === 'packed' ? 1 : 0;
  const steps: [string, string][] = [['Charged', day(o.createdAt)], ['Packed', stage >= 1 ? 'Done' : 'Next'], ['Shipped', day(o.shippedAt) || (stage >= 2 ? 'Done' : '')], ['Delivered', day(o.deliveredAt) || (stage >= 3 ? 'Done' : '')]];
  return (
    <div style={{ position: 'relative', marginTop: 22, display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: '12.5%', right: '12.5%', top: 12.5, height: 3, background: 'var(--line)', borderRadius: 3 }}>
        <div className="trackFill" style={{ height: '100%', width: `${Math.round((stage / 3) * 100)}%`, background: 'linear-gradient(90deg,var(--teal),#E8C766)', borderRadius: 3 }} />
      </div>
      {steps.map(([label, when], i) => (
        <div key={label} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, fontSize: 12, textAlign: 'center', padding: '0 4px' }}>
          <span style={{ width: 28, height: 28, borderRadius: '50%', display: 'grid', placeItems: 'center', transition: 'all .5s', ...(i <= stage ? { background: 'linear-gradient(135deg,#FFF1B8,#E8C766 40%,#B8912F)', color: '#0A1030' } : { background: 'var(--panel)', color: 'var(--muted)', border: '1px solid var(--line)' }) }}>
            {i <= stage ? <Icon name="check" size={14} stroke={3} /> : <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--muted)', opacity: 0.6 }} />}
          </span>
          <b style={{ marginTop: 6, fontSize: 12.5, color: i <= stage ? 'var(--ink)' : 'var(--muted)' }}>{label}</b>
          <span style={{ color: 'var(--muted)' }}>{when}</span>
        </div>
      ))}
    </div>
  );
}

export default async function Wins() {
  const u = await currentUser();
  if (!u) redirect('/join?mode=signin&next=/wins');
  const c = await cols();
  const [pending, orders, follows, reminded, winCount] = await Promise.all([
    c.items.find({ winnerId: u._id, orderId: null, status: 'sold' }).sort({ createdAt: -1 }).toArray(),
    c.orders.find({ buyerId: u._id }).sort({ createdAt: -1 }).limit(30).toArray(),
    c.sellers.find({ _id: { $in: u.following ?? [] } }).toArray(),
    c.shows.find({ _id: { $in: u.reminders ?? [] }, status: { $in: ['scheduled', 'live'] } }).sort({ startsAt: 1 }).toArray(),
    c.items.countDocuments({ winnerId: u._id, status: 'sold' }),
  ]);
  const showIds = [...pending.map((i) => i.showId), ...orders.map((o) => o.showId)];
  const shows = new Map((await c.shows.find({ _id: { $in: showIds } }).toArray()).map((s) => [String(s._id), s]));
  const nextBySeller = new Map((await c.shows.find({ sellerId: { $in: follows.map((f) => f._id) }, status: { $in: ['live', 'scheduled'] } }).sort({ status: 1, startsAt: 1 }).toArray()).map((s) => [String(s.sellerId), s]));
  const storeCounts = new Map((await c.listings.aggregate<{ _id: unknown; n: number }>([{ $match: { sellerId: { $in: follows.map((f) => f._id) }, status: 'active' } }, { $group: { _id: '$sellerId', n: { $sum: 1 } } }]).toArray()).map((x) => [String(x._id), x.n]));
  const card = u.card ? `${u.card.brand} ending ${u.card.last4}` : null;
  const failed = orders.filter((o) => o.status === 'payment_failed');
  const active = orders.filter((o) => o.status === 'paid' && o.fulfilment !== 'delivered');
  const done = orders.filter((o) => o.status === 'paid' && o.fulfilment === 'delivered');
  const pendingShow = pending[0] ? shows.get(String(pending[0].showId)) : null;
  const pendingTotal = pending.reduce((a, i) => a + (i.finalCents ?? 0), 0);
  const name = u.username ?? u.email.split('@')[0];
  const orderTitle = (o: Order) => (o.kind === 'shop' ? 'Shop order' : shows.get(String(o.showId))?.title ?? 'Show');

  const winsPanel = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {failed.map((o) => (
        <div key={String(o._id)} role="alert" className="glass edge pop" style={{ ...CARD, borderColor: 'rgba(229,41,75,.4)' }}>
          <b style={{ color: 'var(--live)' }}>{o.failReason ?? 'Payment failed'}</b>
          <div style={{ fontSize: 13, marginTop: 4 }}>{orderTitle(o)} · {usd(o.totalCents, { cents: true })}. Pay by <b>{o.payDueAt?.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' })} PT</b> to keep these wins.</div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <Link href="/account#card" className="chip">Change card</Link>
            <RetryPay orderId={String(o._id)} label={`Pay ${usd(o.totalCents, { cents: true })}`} />
          </div>
        </div>
      ))}
      {pending.length > 0 && (
        <div className="glass edge up" style={CARD}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}><div style={EYEBROW}>{pendingShow?.status === 'live' ? 'Live now' : 'Waiting for the show to end'}</div><b style={{ fontSize: 16 }}>{pendingShow?.title}</b></div>
            {pendingShow && <Link href={`/live/${pendingShow.slug}`} className="btn gold" style={GOLD_BTN}>Back to the show</Link>}
          </div>
          <div className="spots" style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
            {pending.map((i) => (
              <div key={String(i._id)} className="glass" style={{ borderRadius: 12, padding: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="bc gold" style={{ width: 40, height: 40, borderRadius: 10, display: 'grid', placeItems: 'center', color: '#0A1030', flex: 'none' }}>{(i.spotKey ?? i.name.slice(0, 3)).toUpperCase()}</span>
                <div style={{ flex: 1, minWidth: 0 }}><b>{i.name}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>Won at {i.createdAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' })}</div></div>
                <span className="bc goldtext" style={{ fontSize: 22 }}>{usd(i.finalCents ?? 0, { cents: false })}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)', fontSize: 12.5, color: 'var(--muted)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ color: 'var(--teal)' }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
            {card ? `Your ${card} is charged` : 'You are charged'} {usd(pendingTotal)} plus one shipping fee when the show ends.
          </div>
        </div>
      )}
      {active.map((o, k) => (
        <div key={String(o._id)} className={`glass edge up d${k + 1}`} style={CARD}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}><b style={{ fontSize: 16 }}>Order {o.number}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{orderTitle(o)} · {o.lines.length} item{o.lines.length === 1 ? '' : 's'} · {usd(o.totalCents, { cents: false })}</div></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={OK_PILL}>{{ unfulfilled: 'Paid', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' }[o.fulfilment ?? 'unfulfilled']}</span>
              <Link href={`/orders/${o.number}`} className="lnk" style={{ fontSize: 12.5 }}>{o.tracking ? 'Track package' : 'See order'}</Link>
            </div>
          </div>
          <Track o={o} />
        </div>
      ))}
      <div className="glass edge up d2" style={CARD}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16 }}><b style={{ fontSize: 16 }}>Earlier orders</b><span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{done.length} delivered</span></div>
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column' }}>
          {done.length === 0 && <div style={{ padding: '12px 0', borderTop: '1px solid var(--line)', fontSize: 13, color: 'var(--muted)' }}>{orders.length || pending.length ? 'Delivered orders show here.' : <>Your first win is one tap away. <Link href="/breaks" className="lnk">Find a show</Link></>}</div>}
          {done.map((o) => {
            const cover = shows.get(String(o.showId))?.cover;
            return (
              <Link key={String(o._id)} href={`/orders/${o.number}`} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid var(--line)' }}>
                {cover ? <Image src={cover} alt="" width={38} height={53} sizes="38px" style={{ width: 38, height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 5, flex: 'none' }} /> : <span style={{ width: 38, aspectRatio: '5/7', borderRadius: 5, background: 'var(--thumb-bg)', flex: 'none' }} />}
                <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{orderTitle(o)}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{day(o.createdAt)} · {o.lines.length} item{o.lines.length === 1 ? '' : 's'} · {usd(o.totalCents, { cents: false })}</div></div>
                <span style={OK_PILL}>Delivered</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );

  const followPanel = (
    <div className="glass edge up" style={CARD}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16 }}><b style={{ fontSize: 16 }}>Sellers you follow</b><span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{follows.length} seller{follows.length === 1 ? '' : 's'}</span></div>
      <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column' }}>
        {follows.length === 0 && <div style={{ padding: '12px 0', borderTop: '1px solid var(--line)', fontSize: 13, color: 'var(--muted)' }}>Follow a seller and their next show lands here.</div>}
        {follows.map((f, i) => {
          const nx = nextBySeller.get(String(f._id));
          const meta = nx ? (nx.status === 'live' ? `Live now · ${nx.title}` : `Next: ${nx.title}, ${showWhen(nx.startsAt, nx.status)}`) : `No show scheduled yet · ${storeCounts.get(String(f._id)) ?? 0} singles in the store`;
          const href = nx ? (nx.status === 'live' ? `/live/${nx.slug}` : `/show/${nx.slug}`) : `/seller/${f.slug}`;
          return (
            <div key={String(f._id)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid var(--line)' }}>
              <span className="bc" style={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', background: GRADS[i % 4], color: '#fff', fontSize: 15, flex: 'none' }}>{initials(f.name)}</span>
              <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{f.name}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{meta}</div></div>
              <Link href={href} className="chip">{nx ? (nx.status === 'live' ? 'Watch' : 'See show') : 'Shop'}</Link>
            </div>
          );
        })}
      </div>
    </div>
  );

  const remindPanel = (
    <div className="glass edge up" style={CARD}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16 }}><b style={{ fontSize: 16 }}>Show reminders</b><span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{reminded.length} on</span></div>
      <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column' }}>
        {reminded.length === 0 && <div style={{ padding: '12px 0', borderTop: '1px solid var(--line)', fontSize: 13, color: 'var(--muted)' }}>Tap Remind me on a show and we ping you when it goes live. <Link href="/breaks" className="lnk">See shows</Link></div>}
        {reminded.map((s) => (
          <div key={String(s._id)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid var(--line)' }}>
            <span style={{ width: 44, height: 48, borderRadius: 10, background: 'var(--soft2)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1, flex: 'none' }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em', color: 'var(--muted)' }}>{s.startsAt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/Los_Angeles' }).toUpperCase()}</span>
              <span className="bc" style={{ fontSize: 20, marginTop: 3 }}>{s.startsAt.toLocaleDateString('en-US', { day: 'numeric', timeZone: 'America/Los_Angeles' })}</span>
            </span>
            <Link href={`/show/${s.slug}`} style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{s.title}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>{s.startsAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' })} PT</div></Link>
            <ReminderChip showId={String(s._id)} on />
          </div>
        ))}
      </div>
    </div>
  );

  const aside = (
    <aside className="wside" style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 76 }}>
      <div className="glass edge up" style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 42, height: 42, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,#34D8C8,#1A3F90)', color: '#fff', fontWeight: 700 }}>{name.slice(0, 1).toUpperCase()}</span>
          <div><b>{name}</b><div style={{ fontSize: 12, color: 'var(--muted)' }}>Member since {u.createdAt.getFullYear()}</div></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', textAlign: 'center', gap: 6, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          {[[winCount, 'wins'], [orders.filter((o) => o.status === 'paid').length, 'boxes'], [follows.length, 'following']].map(([v, l]) => (
            <div key={String(l)}><div className="bc goldtext" style={{ fontSize: 26, lineHeight: 1.1 }}>{v}</div><span style={{ fontSize: 11, color: 'var(--muted)' }}>{l}</span></div>
          ))}
        </div>
      </div>
      <div className="glass up d1" style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
        <b style={{ fontSize: 15 }}>Settings</b>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span style={{ color: 'var(--muted)' }}>Card</span><span>{card ?? 'None saved'}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span style={{ color: 'var(--muted)' }}>Email</span><span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ color: 'var(--muted)' }}>Email alerts</span><AlertsSwitch on={u.emailAlerts !== false} /></div>
        <Link href="/account" className="lnk" style={{ fontSize: 12.5 }}>Edit account</Link>
      </div>
    </aside>
  );

  return (
    <Shell active="Your wins" page="wins">
      <div style={{ ...W, paddingTop: 24 }}>
        <h1 style={{ margin: 0, fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: 'clamp(26px,2.6vw,34px)', textTransform: 'uppercase', letterSpacing: '.02em', lineHeight: 1 }}>Your wins &amp; orders</h1>
        <WinsTabs labels={['Wins & orders', `Following${follows.length ? ` (${follows.length})` : ''}`, `Reminders${reminded.length ? ` (${reminded.length})` : ''}`]} panels={[winsPanel, followPanel, remindPanel]} aside={aside} />
      </div>
    </Shell>
  );
}
