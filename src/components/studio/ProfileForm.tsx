'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PhotoPicker } from './PhotoPicker';

export function ProfileForm({ init }: { init: { bio: string; city: string; banner: string | null } }) {
  const [f, setF] = useState(init);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  return (
    <form className="flex flex-col gap-4" onSubmit={async (e) => {
      e.preventDefault();
      const r = await fetch('/api/studio/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) }).then((x) => x.json());
      setMsg(r.ok ? 'Saved' : r.message); router.refresh();
    }}>
      <section className="glass flex flex-col gap-4 rounded-[22px] p-5">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">City<input className="field font-normal" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} maxLength={60} /></label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">About your shop<textarea className="field h-24 py-3 font-normal" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} maxLength={400} /></label>
        <PhotoPicker label="Banner photo" max={1} value={f.banner ? [f.banner] : []} onChange={(v) => setF({ ...f, banner: v[0] ?? null })} presets={['/img/site/studio.webp', '/img/site/crowd.webp', '/img/site/field.webp', '/img/site/court.webp']} />
      </section>
      <div className="flex items-center gap-3"><button className="btn gold h-12 px-8 font-bold">Save</button>{msg && <span role="status" className="text-sm font-semibold text-teal-ink">{msg}</span>}</div>
    </form>
  );
}
