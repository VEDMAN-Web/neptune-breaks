import { CardArt } from './CardArt';

/** A card picture with the holo edge and lift used across the site. Falls back to the gradient art. */
export function CardImage({ src, alt, art, className = '', rotate = 0, priority = false }: {
  src?: string | null; alt: string; art?: string; className?: string; rotate?: number; priority?: boolean;
}) {
  if (!src) return <CardArt art={art ?? 'linear-gradient(160deg,#5B45F0,#2C1E8F)'} className={className} rotate={rotate} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async"
      className={`block object-contain drop-shadow-[0_30px_40px_rgba(40,20,120,.35)] ${className}`}
      style={rotate ? { transform: `rotate(${rotate}deg)` } : undefined} />
  );
}
