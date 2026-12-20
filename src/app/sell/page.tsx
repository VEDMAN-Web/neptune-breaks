import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';

export const metadata = { title: 'Sell on Neptune' };

export default function Sell() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[960px] flex-col gap-6 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <h1 className="text-[clamp(40px,5vw,60px)] font-bold leading-none tracking-[-0.035em]">Run your breaks on Neptune.</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/site/studio-2.webp" alt="A camera on a tripod, ready to stream a break" className="h-72 w-full rounded-[28px] object-cover shadow-[0_30px_70px_-40px_rgba(76,60,170,.6)]" />
        <p className="max-w-xl text-lg text-slate">Seller applications open soon: identity and payouts through Stripe, a 5-step show planner and a host console built for live breaks.</p>
        <SiteFooter />
      </div>
    </div>
  );
}
