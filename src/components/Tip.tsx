/** Small (i) button that shows a plain-English hint on hover or keyboard focus. */
export function Tip({ text }: { text: string }) {
  return (
    <span className="tip align-middle">
      <button type="button" aria-label={`Help: ${text}`} className="grid h-5 w-5 place-items-center rounded-full bg-ink/10 text-[11px] font-bold text-slate">i</button>
      <span role="tooltip">{text}</span>
    </span>
  );
}
