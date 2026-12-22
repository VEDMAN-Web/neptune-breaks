'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Carousel } from '../Carousel';
import { CardTile } from '../CardTile';
import { EYEBROW, H2 } from '../ui';

export type SingleCard = { id: string | null; slug: string | null; title: string; sport: string; grade: string; price: string; img: string | null; art: string };

/** "Fresh singles": sport chips filter a sliding row of cards with quick add-to-cart and save. */
export function Singles({ cards, sports, eyebrow, title, linkLabel, total }: { cards: SingleCard[]; sports: string[]; eyebrow: string; title: string; linkLabel: string; total: number }) {
  const [sport, setSport] = useState(sports[0] ?? 'All');
  const shown = cards.filter((c) => sport === 'All' || c.sport === sport);
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div><div style={EYEBROW}>{eyebrow}</div><h2 style={H2}>{title}</h2></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="chipRow" style={{ display: 'flex', gap: 6, marginRight: 8 }} role="group" aria-label="Filter by sport">
            {sports.map((l) => <button key={l} type="button" className={`chip${sport === l ? ' on' : ''}`} aria-pressed={sport === l} onClick={() => setSport(l)}>{l}</button>)}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 18 }}>
        <Carousel label="Singles" inline padding="8px 4px 14px" resetKey={sport}
          footer={<Link href="/shop" className="lnk" style={{ marginTop: 16, fontSize: 13 }}>{linkLabel.replace('{n}', String(total))} →</Link>}>
          {(shown.length ? shown : cards).map((c, i) => <CardTile key={c.title + i} {...c} i={i} width={181} />)}
        </Carousel>
      </div>
    </>
  );
}
