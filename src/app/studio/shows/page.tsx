import Link from 'next/link';
import { cols } from '@/lib/db';
import { fullWhen } from '@/lib/time';
import { requireSeller } from '@/server/studio';
import { CopyLink } from '@/components/show/ShowExtras';

export const metadata = { title: 'Shows' };

export default async function StudioShows() {
  const seller = await requireSeller();
  const shows = await (await cols()).shows.find({ sellerId: seller._id }).sort({ startsAt: -1 }).limit(60).toArray();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold tracking-tight">Shows</h1><Link href="/studio/shows/new" className="btn gold h-11 px-5 font-bold">+ Plan a show</Link></div>
      {shows.length === 0 && <p className="glass rounded-[22px] p-6 text-slate">No shows yet. Plan your first one.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {shows.map((s) => (
          <article key={String(s._id)} className="glass overflow-hidden rounded-[22px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.cover ? <img src={s.cover} alt="" className="aspect-[16/7] w-full object-cover" loading="lazy" /> : <div className="aspect-[16/7]" style={{ background: s.art }} />}
            <div className="flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2"><b className="text-lg">{s.title}</b><span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${s.status === 'live' ? 'bg-live text-white' : s.status === 'ended' ? 'bg-ink/10' : 'bg-[#EEEAFF] text-violet-ink'}`}>{s.status}</span></div>
              <span className="text-sm text-slate">{fullWhen(s.startsAt)} · {s.spots.length ? `${s.spots.length} spots` : 'Singles'} · {s.remindedCount} reminded</span>
              <div className="flex flex-wrap gap-2">
                {s.status !== 'ended' && <Link href={`/host/${s.slug}`} className="btn btn-dark h-10 px-4 text-sm">Host console</Link>}
                {s.status === 'scheduled' && <Link href={`/studio/shows/${String(s._id)}`} className="btn btn-ghost h-10 px-4 text-sm">Edit</Link>}
                <Link href={`/show/${s.slug}`} className="btn btn-ghost h-10 px-4 text-sm">Public page</Link>
                {s.status === 'scheduled' && <CopyLink path={`/show/${s.slug}`} />}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
