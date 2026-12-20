'use client';
import { useRef, useState } from 'react';

/** Upload one or more photos; shows them in order, first one is the main photo. */
export function PhotoPicker({ value, onChange, max = 8, presets = [], label = 'Photos' }: { value: string[]; onChange: (v: string[]) => void; max?: number; presets?: string[]; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setErr('');
    const fd = new FormData();
    for (const f of Array.from(files).slice(0, max - value.length)) fd.append('file', f);
    const r = await fetch('/api/uploads', { method: 'POST', body: fd }).then((x) => x.json()).catch(() => ({ ok: false, message: 'Upload failed. Try again.' }));
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    onChange([...value, ...r.urls].slice(0, max));
  }
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold">{label}</span>
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={src} className="relative h-32 w-24 overflow-hidden rounded-xl border border-ink/10 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={i === 0 ? 'Main photo' : `Photo ${i + 1}`} className="h-full w-full object-contain" />
            {i === 0 && max > 1 && <span className="absolute left-1 top-1 rounded bg-ink px-1.5 text-[10px] font-bold text-white">MAIN</span>}
            <button type="button" aria-label="Remove photo" onClick={() => onChange(value.filter((v) => v !== src))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-sm font-bold">×</button>
          </div>
        ))}
        {value.length < max && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="grid h-32 w-24 place-items-center rounded-xl border-2 border-dashed border-violet/40 bg-white/60 text-center text-xs font-semibold text-violet">
            {busy ? 'Uploading…' : <>+ Add<br />photo</>}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple={max > 1} className="hidden" onChange={(e) => { void upload(e.target.files); e.target.value = ''; }} />
      {presets.length > 0 && value.length < max && (
        <div className="flex flex-col gap-1.5"><span className="text-xs text-slate">Or pick one of ours:</span>
          <div className="flex flex-wrap gap-2">{presets.map((p) => (
            <button type="button" key={p} onClick={() => onChange([...value, p].slice(0, max))} className="h-16 w-28 overflow-hidden rounded-lg border border-ink/10 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}</div>
        </div>
      )}
      {err && <p role="alert" className="text-sm font-semibold text-lose">{err}</p>}
    </div>
  );
}
