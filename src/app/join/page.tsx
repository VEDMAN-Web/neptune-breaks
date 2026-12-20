import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { Logo } from '@/components/Logo';
import { JoinPage } from '@/components/account/JoinPage';
import { currentUser, readiness } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Join free' };

export default async function Join({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; card?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/';
  const u = await currentUser();
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1100px] flex-col gap-10 px-4 pt-5 sm:px-8">
        <Logo />
        <div className="flex flex-wrap items-center gap-10">
          <div className="flex-[1_1_360px]">
            <h1 className="text-[clamp(40px,5vw,56px)] font-bold leading-[1.02] tracking-[-0.035em]">Your seat at<br />every break.</h1>
            <div aria-hidden className="relative my-6 hidden h-[230px] sm:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/cards/2025-aurora-andre-duval-psa-10-front.webp" alt="" className="float absolute left-0 top-4 w-[140px] -rotate-[10deg] drop-shadow-2xl" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/cards/2023-aurora-jalen-calloway-psa-10-front.webp" alt="" className="float absolute left-[110px] top-0 w-[150px] drop-shadow-2xl [animation-delay:-2s]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/site/box-aurora.webp" alt="" className="absolute left-[240px] top-6 w-[200px]" />
            </div>
            <ul className="mt-5 flex flex-col gap-2.5 text-[15px] font-semibold">
              <li className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#DDF6EF] text-teal-ink" aria-hidden>✓</span>Reminders for shows you like</li>
              <li className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#DDF6EF] text-teal-ink" aria-hidden>✓</span>Free giveaways in every show</li>
              <li className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#DDF6EF] text-teal-ink" aria-hidden>✓</span>Every win from a show ships in one box</li>
            </ul>
          </div>
          <div className="glass w-full max-w-[440px] flex-[1_1_360px] rounded-[28px] bg-white/80 p-6">
            <JoinPage start={readiness(u)} next={next} mode={sp.mode === 'signin' ? 'signin' : 'join'} needCard={sp.card === '1'} />
          </div>
        </div>
        <SiteFooter />
      </div>
    </div>
  );
}
