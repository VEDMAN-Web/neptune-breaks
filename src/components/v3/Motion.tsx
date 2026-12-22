'use client';
import { useEffect } from 'react';

/**
 * One small script for the whole page: reveals sections as they scroll in, pauses every
 * looping animation while the tab is hidden, and focuses search when "/" is pressed.
 */
export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const els = Array.from(document.querySelectorAll('.nb .rv, .nb .rvs'));
    let io: IntersectionObserver | null = null;
    if (reduce || !('IntersectionObserver' in window)) els.forEach((e) => e.classList.add('in'));
    else {
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io?.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      els.forEach((e) => io!.observe(e));
    }
    const vis = () => root.classList.toggle('paused', document.hidden);
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || t.closest('input, textarea, [contenteditable=true]')) return;
      const q = document.getElementById('nb-q') as HTMLInputElement | null;
      if (q) { e.preventDefault(); q.focus(); }
    };
    document.addEventListener('visibilitychange', vis);
    document.addEventListener('keydown', key);
    return () => { io?.disconnect(); document.removeEventListener('visibilitychange', vis); document.removeEventListener('keydown', key); };
  }, []);
  return null;
}
