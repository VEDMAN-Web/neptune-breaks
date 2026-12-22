'use client';
import { useEffect, useState } from 'react';

import { startsIn } from './countdownText';

/** "Starts in 2d 20h" text that keeps counting. Ticks every second only in the last day. */
export function Countdown({ at, initial }: { at: number; initial: string }) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    const run = () => { if (!document.hidden) setText(startsIn(at, Date.now())); };
    run();
    const t = setInterval(run, at - Date.now() < 864e5 ? 1000 : 60000);
    return () => clearInterval(t);
  }, [at]);
  return <span suppressHydrationWarning>{text}</span>;
}
