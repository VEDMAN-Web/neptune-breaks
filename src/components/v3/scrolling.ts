let last = -1e9;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { last = performance.now(); }, { passive: true });

/** True while the page is moving. Self-running demos skip a beat then, so scrolling gets the whole processor. */
export const scrolling = () => performance.now() - last < 250;
