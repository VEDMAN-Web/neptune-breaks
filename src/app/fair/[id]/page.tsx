import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { cols, oid } from '@/lib/db';
import { verifyDraw } from '@/server/auction/fair';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Check a giveaway draw' };

/** Public proof for a giveaway: anyone can recompute the winner from these numbers. */
export default async function Fair({ params }: { params: Promise<{ id: string }> }) {
  const id = oid((await params).id);
  const c = await cols();
  const g = id ? await c.giveaways.findOne({ _id: id }) : null;
  if (!g) notFound();
  const show = await c.shows.findOne({ _id: g.showId });
  const drawn = g.status === 'drawn' && g.winnerIndex !== null;
  const check = drawn ? verifyDraw({ seed: g.seed, commitment: g.commitment, giveawayId: String(g._id), entrantIds: g.entrants, winnerIndex: g.winnerIndex! }) : null;
  const row = (k: string, v: string) => (
    <div className="flex flex-col gap-1 border-b border-ink/5 py-3 sm:flex-row sm:gap-6"><dt className="w-44 shrink-0 text-sm font-semibold text-slate">{k}</dt><dd className="num break-all text-sm">{v}</dd></div>
  );
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Blobs />
      <div className="relative mx-auto flex max-w-[960px] flex-col gap-5 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <h1 className="text-4xl font-bold">Giveaway check</h1>
        <p className="text-slate">{g.prize} · {show ? <Link className="font-semibold text-violet" href={`/show/${show.slug}`}>{show.title}</Link> : null}</p>
        {check && (
          <div role="status" className={`rounded-[20px] p-4 font-semibold ${check.ok ? 'bg-teal-soft text-teal-ink' : 'bg-lose-soft text-lose'}`}>
            {check.ok ? `Checked: the draw is fair. Winner: ${g.winnerName} (entry #${g.winnerIndex! + 1} of ${g.entrants.length}).` : 'This draw does not check out. Please contact support.'}
          </div>
        )}
        <dl className="glass rounded-[22px] px-5 py-2">
          {row('Promise (published before entries closed)', g.commitment)}
          {row('Entries', String(g.entrants.length))}
          {row('Secret number', drawn ? g.seed : 'Revealed after the draw')}
          {row('Entries fingerprint', g.entriesHash ?? 'Shown when entries close')}
          {row('Winning entry', drawn ? `#${g.winnerIndex! + 1}` : 'Not drawn yet')}
        </dl>
        <section id="how" className="glass rounded-[22px] p-5 text-[15px]">
          <h2 className="mb-2 text-lg font-bold">How to check it yourself</h2>
          <ol className="list-decimal space-y-1 pl-5 text-slate">
            <li>SHA-256 of the secret number must equal the promise. That proves the number was fixed before anyone entered.</li>
            <li>The entries fingerprint is SHA-256 of the entrant ids, in entry order, joined by commas.</li>
            <li>Winning entry = HMAC-SHA256(secret, “giveaway id:fingerprint”) as a number, modulo the number of entries, plus 1.</li>
          </ol>
          <p className="mt-2 text-sm text-slate">Giveaway id: <span className="num">{String(g._id)}</span>. Entry is always free.</p>
        </section>
        <SiteFooter />
      </div>
    </div>
  );
}
