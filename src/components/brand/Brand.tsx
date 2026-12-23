import { LOGO } from './paths';

/** The trident N. Colours come from the --lg-* values in globals.css, so it follows light and dark by itself. */
function Mark() {
  return (
    <>
      <path fill="var(--lg-n)" d={LOGO.N} /><path fill="var(--lg-f)" d={LOGO.F} />
      <path fill="var(--lg-g)" d={LOGO.S} /><path fill="var(--lg-h)" d={LOGO.R} />
    </>
  );
}

type Props = { height: number; className?: string; style?: React.CSSProperties };
const box = (v: readonly number[], h: number) => ({ viewBox: v.join(' '), height: h, width: Math.round(((h * v[2]) / v[3]) * 10) / 10 });

/** Symbol only. */
export function BrandMark({ height, className, style }: Props) {
  return <svg {...box([26, -8, 148, 230], height)} className={className} style={{ display: 'block', flex: 'none', ...style }} aria-hidden="true"><Mark /></svg>;
}

/** Symbol and name. `stacked` puts the name under the symbol. Use inside a link or heading that carries the name. */
export function BrandLogo({ height, stacked, className, style }: Props & { stacked?: boolean }) {
  return (
    <svg {...box(stacked ? LOGO.sv : LOGO.hv, height)} className={className} style={{ display: 'block', flex: 'none', ...style }} aria-hidden="true">
      <Mark />
      <path fill="var(--lg-t)" d={stacked ? LOGO.s1 : LOGO.h1} /><path fill="var(--lg-b)" d={stacked ? LOGO.s2 : LOGO.h2} />
    </svg>
  );
}
