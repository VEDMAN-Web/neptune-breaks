'use client';
import { useEffect } from 'react';

/**
 * One small script for the whole page: reveals sections as they scroll in, stops looping
 * animations while they are off screen or the tab is hidden, and focuses search when "/" is pressed.
 */
export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const els = Array.from(document.querySelectorAll('.nb .rv, .nb .rvs'));
    let io: IntersectionObserver | null = null;
    // Anything above the bottom of the screen counts as seen, however fast the scroll, so no section can stay
    // hidden. Phones start a little before the section arrives, because a flick covers a whole screen.
    const rootMargin = window.matchMedia('(hover: none)').matches ? '100000px 0px 160px 0px' : '100000px 0px -60px 0px';
    if (reduce || !('IntersectionObserver' in window)) els.forEach((e) => e.classList.add('in'));
    else {
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io?.unobserve(e.target); } }), { threshold: 0, rootMargin });
      els.forEach((e) => io!.observe(e));
    }
    // Loops only run where they can be seen, so scrolling has nothing extra to draw.
    const loops = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '80px 0px' }) : null;
    document.querySelectorAll('.nb main section, .nb main article, .nb main aside, .nb main [data-loop], .nb .aur, .nb footer').forEach((e) => loops?.observe(e));
    const vis = () => root.classList.toggle('paused', document.hidden);
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || t.closest('input, textarea, [contenteditable=true]')) return;
      const q = document.getElementById('nb-q') as HTMLInputElement | null;
      if (q) { e.preventDefault(); q.focus(); }
    };
    document.addEventListener('visibilitychange', vis);
    document.addEventListener('keydown', key);
    return () => { io?.disconnect(); loops?.disconnect(); document.removeEventListener('visibilitychange', vis); document.removeEventListener('keydown', key); };
  }, []);
  return null;
}
