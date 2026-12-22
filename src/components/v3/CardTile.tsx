import Image from 'next/image';
import Link from 'next/link';
import { QuickActions } from './QuickActions';

export const CARD_ARTS = ['linear-gradient(150deg,#FFE3A8,#E8C766 40%,#C4862F 75%,#FFF1C2)', 'linear-gradient(150deg,#DDE5FF,#8E9CF5 35%,#F4CBFF 60%,#A9F3E8)', 'linear-gradient(150deg,#BFF7E9,#34D8C8 40%,#1E7F8A 80%,#C9FFF4)', 'linear-gradient(150deg,#2A2F45,#6B5B2E 35%,#E8C766 55%,#2A2F45)'];

/** A single card for sale, as drawn in the Shop and Card designs: holo frame, tilt, quick add on hover. */
export function CardTile({ id, slug, title, grade, price, img, art, i, eager = false, width }: { id: string | null; slug: string | null; title: string; grade: string; price: string; img: string | null; art: string; i: number; eager?: boolean; width?: number }) {
  const href = slug ? `/card/${slug}` : '/shop';
  return (
    <article className="glass card" style={{ borderRadius: 14, padding: 9, display: 'flex', flexDirection: 'column', gap: 8, ...(width ? { flex: `0 0 ${width}px` } : {}) }}>
      <span className="tilt" style={{ position: 'relative', display: 'block', borderRadius: 9, padding: 4, background: CARD_ARTS[i % CARD_ARTS.length] }}>
        <Link href={href} tabIndex={-1} aria-hidden="true" style={{ display: 'block' }}>
          {img
            ? <Image src={img} alt={title} width={180} height={252} sizes="(max-width: 700px) 45vw, 180px" loading={eager ? 'eager' : 'lazy'} priority={eager} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 6 }} />
            : <span style={{ display: 'block', width: '100%', aspectRatio: '5/7', borderRadius: 6, background: art }} />}
        </Link>
        <span className="glare" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(110deg,transparent 30%,rgba(255,255,255,.5) 48%,transparent 62%)' }} />
        {id && <QuickActions id={id} />}
      </span>
      <Link href={href} style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.3, height: 33, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{title}</Link>
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="bc" style={{ background: 'var(--badge-bg)', color: 'var(--badge-ink)', border: '1px solid var(--line)', padding: '0 6px', borderRadius: 5, fontSize: 12 }}>{grade}</span>
        <span className="bc goldtext" style={{ fontSize: 20 }}>{price}</span>
      </span>
    </article>
  );
}
