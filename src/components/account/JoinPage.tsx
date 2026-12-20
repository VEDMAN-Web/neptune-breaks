'use client';
import { useCallback } from 'react';
import { JoinFlow, type Readiness } from '@/components/JoinFlow';

export function JoinPage({ start, next, mode, needCard }: { start: Readiness; next: string; mode: 'join' | 'signin'; needCard: boolean }) {
  // A full page load, so the header and the live connection pick up the new session.
  const done = useCallback(() => { window.location.href = next; }, [next]);
  return <JoinFlow start={start} needCard={needCard} returnTo={next} onDone={done} mode={mode} />;
}
