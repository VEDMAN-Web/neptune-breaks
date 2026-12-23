import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { currentUser, readiness } from '@/lib/auth';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';
import { getContent } from '@/lib/content';
import { pageMeta } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { BrandMark } from '@/components/brand/Brand';
import { JoinForm } from '@/components/v3/join/JoinForm';
import { W, EYEBROW } from '@/components/v3/ui';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> { return pageMeta('join', '/join', { title: 'Join free', noindex: true }); }

export default async function Join({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; card?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/';
  const c = await cols();
  const [u, copy, listings, sold, live] = await Promise.all([
    currentUser(), getContent('join'),
    c.listings.find({ status: 'active', 'photos.0': { $exists: true } }).sort({ priceCents: -1 }).limit(4).toArray(),
    c.items.find({ status: 'sold', finalCents: { $ne: null } }).sort({ createdAt: -1 }).limit(3).toArray(),
    c.shows.findOne({ status: { $in: ['live', 'scheduled'] } }, { sort: { status: 1, startsAt: 1 } }),
  ]);
  const photos = listings.map((l) => l.photos[0]);
  const feed = sold.map((s, i) => ({ who: s.leaderName ?? 'bidder', what: s.name, price: usd(s.finalCents ?? 0, { cents: false }), img: photos[(i + 1) % Math.max(1, photos.length)] }));
  return (
    <Shell page="join">
      <div style={{ ...W, paddingTop: 34 }}>
        <div className="glass edge up joinGrid" style={{ borderRadius: 24, overflow: 'hidden', display: 'grid', gridTemplateColumns: '1fr 1fr', minHeight: 560 }}>
          <div className="joinArt" style={{ position: 'relative', background: 'var(--player-bg)', padding: 36, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden', gap: 24 }}>
            <div style={{ position: 'relative', zIndex: 2 }}>
              <BrandMark height={62} style={{ marginBottom: 16 }} />
              <div style={EYEBROW}>{copy.eyebrow}</div>
              <h1 className="bc joinH1" style={{ margin: '8px 0 0', fontSize: 50, lineHeight: 0.95 }}>
                <span className="line"><span>{copy.line1}</span></span>
                <span className="line"><span className="goldtext shim" data-t={copy.line2} style={{ animationDelay: '.12s' }}>{copy.line2}</span></span>
              </h1>
              <ul style={{ margin: '18px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13.5 }}>
                {copy.perks.map((p, i) => <li key={p} className={`up d${i + 2}`} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ color: 'var(--teal)' }}><Icon name="check" /></span>{p}</li>)}
              </ul>
            </div>
            {['+$5', 'Bid', 'Won'].map((t, i) => (
              <div key={t} aria-hidden="true" className="bub joinBub" style={{ position: 'absolute', zIndex: 3, right: [190, 36, 112][i], bottom: [190, 214, 256][i], padding: '4px 10px', borderRadius: 999, background: 'var(--chip-bg)', border: '1px solid var(--gold-line3)', color: i === 2 ? 'var(--teal)' : 'var(--gold-ink)', fontSize: 12, fontWeight: 700, animationDelay: `-${i * 1.2}s` }}>{t}</div>
            ))}
            <div className="joinFan" style={{ position: 'absolute', right: 40, bottom: 60, width: 0, height: 0 }}>
              <div className="spin" aria-hidden="true" style={{ position: 'absolute', left: -150, top: -150, width: 300, height: 300, borderRadius: '50%', background: 'conic-gradient(from 0deg, var(--glow1), transparent 30%, var(--glow5), transparent 65%, var(--glow3))', filter: 'blur(28px)' }} />
              {photos.slice(0, 3).map((src, j) => (
                <div key={j} className="fanC" style={{ position: 'absolute', width: 130, left: -65, top: -90, padding: 5, borderRadius: 12, background: 'linear-gradient(150deg,#C9D6FF,#7C8CF0 30%,#F2C6FF 55%,#9EF0E4 80%,#E6ECFF)', animationDelay: `-${j * 3}s` }}>
                  <Image src={src} alt="" width={120} height={168} sizes="220px" quality={88} priority={j === 0} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 7 }} />
                </div>
              ))}
            </div>
            <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {feed.length > 0 && (
                <div className="glass up d5 joinFeed" style={{ width: 'min(300px, 58%)', borderRadius: 16, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' }}><span className="dot ring" style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--live)' }} />Just won</div>
                  {feed.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {f.img && <Image src={f.img} alt="" width={26} height={36} sizes="26px" style={{ width: 26, height: 36, borderRadius: 4, objectFit: 'cover', flex: 'none' }} />}
                      <div style={{ flex: 1, minWidth: 0, lineHeight: 1.3 }}>
                        <div style={{ fontWeight: 600, fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.who}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.what}</div>
                      </div>
                      <span className="bc" style={{ fontSize: 18, color: 'var(--gold-ink)' }}>{f.price}</span>
                    </div>
                  ))}
                </div>
              )}
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{copy.ageNote}</span>
            </div>
          </div>
          <div className="joinForm" style={{ padding: '40px 44px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
            <JoinForm start={readiness(u)} next={next} mode={sp.mode === 'signin' ? 'signin' : 'join'} needCard={sp.card === '1'} />
            <span className="desc" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{copy.fine}</span>
            {live && (
              <Link href={live.status === 'live' ? `/live/${live.slug}` : `/show/${live.slug}`} className="glass card up d6" style={{ marginTop: 8, borderRadius: 14, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 12 }}>
                {(live.cover ?? photos[0]) && <Image src={(live.cover ?? photos[0])!} alt="" width={30} height={42} sizes="30px" style={{ width: 30, height: 42, borderRadius: 5, objectFit: 'cover', flex: 'none' }} />}
                <div style={{ flex: 1, minWidth: 0, lineHeight: 1.3 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, letterSpacing: '.08em', color: live.status === 'live' ? 'var(--live)' : 'var(--teal)' }}>{live.status === 'live' && <span className="dot" style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--live)' }} />}{live.status === 'live' ? 'LIVE NOW' : 'NEXT SHOW'}</div>
                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{live.title}</div>
                </div>
                <span className="lnk" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>Watch free</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
