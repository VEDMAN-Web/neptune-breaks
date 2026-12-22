import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { currentUser } from '@/lib/auth';
import { getContent } from '@/lib/content';
import { upcomingShows } from '@/lib/queries';
import { fullWhen } from '@/lib/time';
import { pageMeta, JsonLd, breadcrumbLd, eventLd } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { Countdown } from '@/components/v3/Countdown';
import { startsIn } from '@/components/v3/countdownText';
import { Remind } from '@/components/v3/Remind';
import { W, GOLD_BTN } from '@/components/v3/ui';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> { return pageMeta('breaks', '/breaks'); }

const chip: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '3px 9px', borderRadius: 99, background: 'var(--soft)', border: '1px solid var(--line)', color: 'var(--muted)', whiteSpace: 'nowrap' };

/** The full schedule: every live and upcoming show. */
export default async function Breaks() {
  const [u, copy, site, shows] = await Promise.all([currentUser(), getContent('breaks'), getContent('site'), upcomingShows(40)]);
  const now = Date.now();
  return (
    <Shell active="Breaks" page="breaks">
      <JsonLd data={[breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Breaks', path: '/breaks' }]), ...shows.slice(0, 20).map((s) => eventLd(s, site))]} />
      <div style={{ ...W, paddingTop: 26 }}>
        <h1 className="bc" style={{ margin: 0, fontSize: 'clamp(32px,4vw,46px)', lineHeight: 1 }}>{copy.title}</h1>
        <p style={{ margin: '10px 0 0', maxWidth: 600, color: 'var(--muted)', textAlign: 'left' }}>{copy.text} <Link href="/how-card-breaks-work" className="lnk">How breaks work</Link></p>
        {shows.length === 0 && <div className="glass" style={{ marginTop: 24, borderRadius: 16, padding: 30, color: 'var(--muted)' }}>{copy.empty}</div>}
        <div className="rvs in breaksGrid" style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 16 }}>
          {shows.map((s, i) => {
            const live = s.status === 'live';
            const href = live ? `/live/${s.slug}` : `/show/${s.slug}`;
            const at = s.startsAt.getTime();
            return (
              <article key={s.id} className="glass edge card" style={{ borderRadius: 18, padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Link href={href} aria-label={s.title} style={{ position: 'relative', display: 'block', aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden', background: s.art }}>
                  {s.cover && <Image src={s.cover} alt="" fill sizes="(max-width: 700px) 92vw, 380px" priority={i < 3} style={{ objectFit: 'cover' }} />}
                  <span className="bc" style={{ position: 'absolute', left: 10, top: 10, fontSize: 13, letterSpacing: '.06em', padding: '2px 9px', borderRadius: 7, ...(live ? { background: 'var(--live)', color: '#fff' } : { background: 'var(--chip-bg)', color: 'var(--gold-ink)', border: '1px solid var(--gold-line3)' }) }}>{live ? 'Live now' : <Countdown at={at} initial={startsIn(at, now)} />}</span>
                </Link>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 4px 4px', flex: 1 }}>
                  <span className="bc" style={{ color: 'var(--teal)', fontSize: 14, letterSpacing: '.05em' }}>{live ? 'On now' : fullWhen(s.startsAt)}</span>
                  <h2 style={{ margin: 0, fontSize: 16, lineHeight: 1.3, fontWeight: 700 }}><Link href={href}>{s.title}</Link></h2>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <span style={chip}>{s.sellerName}</span>
                    <span style={chip}>{s.format === 'team' ? `${s.spotsLeft} teams open` : 'Singles and giveaways'}</span>
                    {s.remindedCount > 0 && <span style={chip}><Icon name="bell" size={12} />{s.remindedCount.toLocaleString('en-US')}</span>}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <Link href={href} className={live ? 'btn gold' : 'lnk'} style={live ? { ...GOLD_BTN, height: 36 } : { fontSize: 13 }}>{live ? 'Watch free' : s.format === 'team' ? 'See the teams' : 'See the show'}</Link>
                    {!live && <Remind showId={s.id} on={!!u?.reminders.some((r) => String(r) === s.id)} returnTo="/breaks" />}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}
