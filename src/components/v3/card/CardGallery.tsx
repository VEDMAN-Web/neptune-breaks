'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

/** Big holo card with photo thumbs. Gently turns on its own, follows the pointer, and opens full size. */
export function CardGallery({ photos, alt, art }: { photos: string[]; alt: string; art: string }) {
  const [pic, setPic] = useState(0);
  const [tilt, setTilt] = useState<{ x: number; y: number } | null>(null);
  const [auto, setAuto] = useState(0);
  const [zoom, setZoom] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const labels = ['Front', 'Back', 'Slab label', 'Detail'];
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => { if (!document.hidden) setAuto((s) => s + 1); }, 1600);
    return () => clearInterval(t);
  }, []);
  const ry = tilt ? tilt.x * 18 : [-10, 0, 10, 0][auto % 4];
  const rx = tilt ? -tilt.y * 12 : 4;
  const src = photos[pic];
  return (
    <div ref={stage} onPointerMove={(e) => { const r = stage.current!.getBoundingClientRect(); setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }); }} onPointerLeave={() => setTilt(null)} onPointerCancel={() => setTilt(null)} className="cardStage"
      style={{ flex: 1, position: 'relative', borderRadius: 20, background: 'var(--player-bg)', boxShadow: 'var(--player-shadow)', minHeight: 420, display: 'grid', placeItems: 'center', overflow: 'hidden', padding: '28px 0' }}>
      {photos.length > 1 && (
        <div className="glass cardThumbs" role="group" aria-label="Photos" style={{ position: 'absolute', zIndex: 2, left: 14, top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: 6, padding: 6, borderRadius: 14 }}>
          {photos.map((p, i) => (
            <button key={p} type="button" onClick={() => setPic(i)} aria-label={`Show ${labels[i] ?? `photo ${i + 1}`}`} aria-pressed={pic === i} style={{ width: 52, padding: 3, borderRadius: 9, cursor: 'pointer', background: 'transparent', transition: 'all .25s', border: `2px solid ${pic === i ? '#E8C766' : 'var(--line)'}` }}>
              <Image src={p} alt="" width={46} height={64} sizes="46px" style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 6 }} />
            </button>
          ))}
        </div>
      )}
      <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '-10%', width: 320, height: '120%', transform: 'translateX(-50%)', clipPath: 'polygon(40% 0,60% 0,100% 100%,0 100%)', background: 'linear-gradient(180deg,var(--cone),transparent 70%)' }} />
      <div className="cardBig" style={{ animation: 'bob 6s ease-in-out infinite', width: 'min(250px, calc(100% - 170px))' }}>
        <div style={{ position: 'relative', width: '100%', padding: 8, borderRadius: 16, background: 'linear-gradient(150deg,#DDE5FF,#8E9CF5 35%,#F4CBFF 60%,#A9F3E8)', boxShadow: 'var(--cardglow)', transform: `perspective(900px) rotateY(${ry}deg) rotateX(${rx}deg)`, transition: tilt ? 'transform .15s ease-out' : 'transform 1.2s cubic-bezier(.65,0,.35,1)' }}>
          <div className="shine" style={{ borderRadius: 10, overflow: 'hidden' }}>
            {src
              ? <Image src={src} alt={alt} width={240} height={336} sizes="280px" quality={88} priority style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover' }} />
              : <span style={{ display: 'block', width: '100%', aspectRatio: '5/7', background: art }} />}
          </div>
        </div>
      </div>
      {src && (
        <button type="button" className="arrow" onClick={() => setZoom(true)} style={{ position: 'absolute', right: 14, bottom: 14 }} aria-label="See full size">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5M11 8v6M8 11h6" /></svg>
        </button>
      )}
      <span className="glass hoverOnly" style={{ position: 'absolute', left: 14, bottom: 14, padding: '4px 10px', borderRadius: 8, fontSize: 12 }}>Hover to tilt{photos.length > 1 ? ` · ${photos.length} photos` : ''}</span>
      {zoom && src && (
        <div role="dialog" aria-modal="true" aria-label={alt} onClick={() => setZoom(false)} onKeyDown={(e) => e.key === 'Escape' && setZoom(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'var(--dimmer)', backdropFilter: 'blur(8px)', display: 'grid', placeItems: 'center', padding: 20, cursor: 'zoom-out' }}>
          <Image src={src} alt={alt} width={600} height={840} sizes="(max-width: 700px) 90vw, 600px" style={{ maxHeight: '90vh', width: 'auto', height: 'auto', borderRadius: 14, boxShadow: 'var(--cardglow)' }} />
          <button type="button" autoFocus className="arrow" aria-label="Close" style={{ position: 'absolute', top: 20, right: 20 }} onClick={() => setZoom(false)}>×</button>
        </div>
      )}
    </div>
  );
}
