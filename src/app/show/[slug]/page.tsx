import Link from 'next/link';
import Image from 'next/image';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { showBySlug } from '@/lib/queries';
import { fullWhen } from '@/lib/time';
import { usd } from '@/lib/money';
import { getContent } from '@/lib/content';
import { pageMeta, JsonLd, eventLd, breadcrumbLd } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { CountBoxes, RemindBig, CopyLink, ShowTabs } from '@/components/v3/show/ShowParts';
import { W } from '@/components/v3/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = await showBySlug((await params).slug);
  if (!r) return {};
  const { show, seller } = r;
  return pageMeta('show', `/show/${show.slug}`, {
    title: show.title,
    description: `${show.format === 'team' ? `Pick your team in ${show.title}. ${show.spots.length} named teams, auctioned live` : `${show.title}, live`} ${fullWhen(show.startsAt)}${seller ? ` with ${seller.name}` : ''}. One charge, one box.`,
    image: show.cover ?? null,
  });
}

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/** The page sellers share before a show: countdown, reminder, the teams up for grabs. */
export default async function ShowPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await showBySlug(slug);
  if (!r) notFound();
  const { show, seller } = r;
  if (show.status === 'live') redirect(`/live/${show.slug}`);
  const [user, c, site] = await Promise.all([currentUser(), cols(), getContent('site')]);
  const [soldSpots, listings, past] = await Promise.all([
    c.items.find({ showId: show._id, status: 'sold', spotKey: { $ne: null } }).project<{ spotKey: string }>({ spotKey: 1 }).toArray(),
    c.listings.find({ sellerId: show.sellerId, status: 'active' }).sort({ createdAt: -1 }).limit(3).toArray(),
    // What spots from this seller's earlier team breaks sold for, to set expectations honestly.
    c.items.find({ status: 'sold', spotKey: { $ne: null }, finalCents: { $ne: null }, showId: { $ne: show._id } }).sort({ createdAt: -1 }).limit(200).project<{ finalCents: number }>({ finalCents: 1 }).toArray(),
  ]);
  const taken = new Set(soldSpots.map((i) => i.spotKey));
  const id = String(show._id);
  const path = `/show/${show.slug}`;
  const prices = past.map((p) => p.finalCents).sort((a, b) => a - b);
  const priceHint = prices.length >= 8 ? `${usd(prices[Math.floor(prices.length * 0.1)], { cents: false })} and ${usd(prices[Math.floor(prices.length * 0.9)], { cents: false })}` : null;
  const pics = listings.flatMap((l) => (l.photos?.[0] ? [l.photos[0]] : []));
  const photos = pics.length ? pics : show.cover ? [show.cover] : [];
  const isTeam = show.format === 'team' && show.spots.length > 0;
  const when = fullWhen(show.startsAt);
  const stats = isTeam
    ? [{ v: String(show.spots.length), l: 'team spots' }, { v: String(show.remindedCount), l: 'reminded' }, { v: '1', l: 'box for your wins' }]
    : [{ v: String(show.remindedCount), l: 'reminded' }, { v: '1', l: 'charge after the show' }, { v: '1', l: 'box for your wins' }];

  return (
    <Shell active="Breaks" page="show">
      <JsonLd data={[eventLd({ slug: show.slug, title: show.title, startsAt: show.startsAt, status: show.status, sellerName: seller?.name ?? site.name, cover: show.cover ?? null }, site), breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Breaks', path: '/breaks' }, { name: show.title, path }])]} />
      <section style={{ ...W, paddingTop: 22 }}>
        <div className="glass edge up showHero" style={{ borderRadius: 22, overflow: 'hidden', display: 'grid', gridTemplateColumns: '1fr 340px' }}>
          <div style={{ padding: '30px 32px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '24px 28px' }}>
            <div style={{ flex: '1 1 320px', minWidth: 0 }}>
              {seller && (
                <Link href={`/seller/${seller.slug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span className="gold" style={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, color: '#0A1030' }}>{initials(seller.name)}</span>
                  <b style={{ fontSize: 13 }}>{seller.name}</b>
                  {seller.verified && <span style={{ fontSize: 12, color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 4 }}><Icon name="check" size={13} />Verified</span>}
                </Link>
              )}
              <h1 className="bc showH1" style={{ margin: '12px 0 0', fontSize: 36, lineHeight: 1 }}>{show.title}</h1>
              <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
                <span className="chip" style={{ cursor: 'default' }}>{when}</span>
                <span className="chip" style={{ cursor: 'default' }}>{isTeam ? 'Pick your team' : 'Singles + giveaways'}</span>
                <span className="chip" style={{ cursor: 'default' }}>{show.remindedCount} reminded</span>
              </div>
              <div style={{ marginTop: 18, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {show.status === 'scheduled' && <RemindBig showId={id} on={!!user?.reminders.some((x) => x.equals(show._id))} returnTo={path} />}
                <CopyLink path={path} />
              </div>
            </div>
            <div className="glass showCount" style={{ flex: '0 0 auto', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {show.status === 'scheduled' ? (
                <>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>Starts in</span>
                  <CountBoxes at={show.startsAt.getTime()} />
                </>
              ) : <b style={{ fontSize: 15 }}>This show has ended.</b>}
              <div style={{ height: 1, background: 'var(--line)' }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, textAlign: 'center' }}>
                {stats.map((s) => <div key={s.l}><div className="bc goldtext" style={{ fontSize: 24, lineHeight: 1 }}>{s.v}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.l}</div></div>)}
              </div>
            </div>
          </div>
          <div className="showFan" style={{ position: 'relative', background: 'var(--player-bg)', minHeight: 330, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
            <div style={{ position: 'relative', width: 0, height: 0 }}>
              {photos.map((src, j) => (
                <div key={j} className="fanC" style={{ position: 'absolute', width: 120, left: -60, top: -84, padding: 5, borderRadius: 12, background: 'linear-gradient(150deg,#C9D6FF,#7C8CF0 30%,#F2C6FF 55%,#9EF0E4 80%,#E6ECFF)', animationDelay: `-${j * 3}s` }}>
                  <Image src={src} alt="" width={110} height={154} sizes="220px" quality={88} priority={j === 0} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 7 }} />
                </div>
              ))}
            </div>
            <span className="glass" style={{ position: 'absolute', left: 14, bottom: 14, padding: '3px 9px', borderRadius: 7, fontSize: 12 }}>{isTeam ? `Team break · ${show.spots.length} spots` : 'Singles show'}</span>
          </div>
        </div>
      </section>
      <section className="rv" style={{ ...W, marginTop: 28 }}>
        <ShowTabs showId={id} returnTo={path} liveHref={`/live/${show.slug}`} initial={user?.stars[id] ?? []} rules={site.showRules} priceHint={priceHint} boxNote={show.boxNote}
          boxStats={stats} teams={show.spots.map((s) => ({ key: s.key, name: s.name, color: s.color, sold: taken.has(s.key) }))} />
      </section>
    </Shell>
  );
}
