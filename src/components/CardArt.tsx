/** Placeholder card art until sellers upload photos (shop phase). */
export function CardArt({ art, label, className = '', rotate = 0 }: { art: string; label?: string; className?: string; rotate?: number }) {
  return (
    <div className={`holo-frame rounded-[15px] p-[7px] shadow-[0_40px_70px_-28px_rgba(60,40,150,.5)] ${className}`} style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }} aria-hidden>
      <div className="relative h-full w-full overflow-hidden rounded-[9px]" style={{ background: art }}>
        <svg width="100%" height="100%" viewBox="0 0 100 140" className="absolute inset-0"><circle cx="50" cy="52" r="17" fill="rgba(255,255,255,.3)" /><path d="M18 124c2-28 15-42 32-42s30 14 32 42z" fill="rgba(255,255,255,.3)" /></svg>
        {label && <div className="absolute inset-x-2 bottom-2 rounded-md bg-white/90 px-2 py-1 text-[10px] font-bold text-[#1A3F90]">{label}</div>}
      </div>
    </div>
  );
}
