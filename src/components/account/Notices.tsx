'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

type N = { id: string; kind: string; title: string; body: string; href: string; read: boolean; when: string };
const TINT: Record<string, string> = { live: '#EEEAFF', won: '#DDF6EF', paid: '#DDF6EF', payment_failed: '#FFE8EC', shipped: '#FFEBDD', delivered: '#DDF6EF', price_drop: '#DDF6EF', case: '#FFE8EC', giveaway: '#FFF0BF', seller: '#EEEAFF' };
const ICON: Record<string, string> = { live: '●', won: '★', paid: '✓', payment_failed: '!', shipped: '➜', delivered: '✓', price_drop: '↓', case: '!', giveaway: '🎁', seller: '$' };

export function Notices({ items }: { items: N[] }) {
  const [list, setList] = useState(items);
  const router = useRouter();
  const unread = list.filter((n) => !n.read).length;
  const markAll = async () => { await fetch('/api/notices/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); setList(list.map((n) => ({ ...n, read: true }))); router.refresh(); };
  const open = (id: string) => { void fetch('/api/notices/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between"><span className="font-semibold text-slate">{unread} unread</span>{unread > 0 && <button className="font-semibold text-violet" onClick={() => void markAll()}>Mark all as read</button>}</div>
      {list.length === 0 && (
        <div className="glass flex flex-col items-center gap-2 rounded-[24px] p-10 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/site/box-nova.webp" alt="" className="w-32" />
          <p className="font-semibold">Nothing yet</p><p className="text-sm text-slate">Set a reminder on a show and we’ll ping you when it goes live.</p>
        </div>
      )}
      {list.map((n) => (
        <Link key={n.id} href={n.href} onClick={() => open(n.id)} className={`glass lift flex items-start gap-3 rounded-[20px] p-4 ${n.read ? 'opacity-75' : ''}`}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg font-bold" style={{ background: TINT[n.kind] ?? '#EEEAFF' }} aria-hidden>{ICON[n.kind] ?? '•'}</span>
          <span className="min-w-0 flex-1"><b>{n.title}</b> <span className="text-slate">{n.body}</span><br /><span className="text-xs text-slate">{n.when}</span></span>
          {!n.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-live" aria-label="Unread" />}
        </Link>
      ))}
    </div>
  );
}
