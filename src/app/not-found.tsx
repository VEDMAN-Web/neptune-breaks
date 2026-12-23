import Link from 'next/link';
import { Shell } from '@/components/v3/Shell';
import { BrandMark } from '@/components/brand/Brand';
import { GOLD_BTN } from '@/components/v3/ui';

export default function NotFound() {
  return (
    <Shell page="notfound">
      <div style={{ minHeight: '55vh', display: 'grid', placeItems: 'center', textAlign: 'center', padding: '60px 20px' }}>
        <div>
          <BrandMark height={104} style={{ margin: '0 auto 22px' }} />
          <h1 style={{ margin: 0, fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: 44, textTransform: 'uppercase' }}>Page not found</h1>
          <p style={{ color: 'var(--muted)', margin: '10px 0 20px', textAlign: 'center' }}>That link may be old. The live shows and singles are one tap away.</p>
          <Link href="/" className="btn gold" style={{ ...GOLD_BTN, height: 46, padding: '0 22px' }}>Go home</Link>
        </div>
      </div>
    </Shell>
  );
}
