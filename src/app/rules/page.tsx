import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';

export const metadata = { title: 'Bidding rules' };

const sections: Array<[string, string, string[]]> = [
  ['bidding', 'Bidding rules', [
    'A bid is a promise to pay. The highest bid when the clock reaches zero wins.',
    'Bids are handled in the order the server receives them, so two people can never win the same item.',
    'A bid in the last 5 seconds resets the clock to 5 seconds, so nobody can snipe at the buzzer. Sudden-death items are marked and never add time.',
    'A max bid lets us bid for you, one step at a time, only as high as needed. Nobody sees your max. Sellers can never bid in their own shows.',
  ]],
  ['charges', 'When am I charged?', [
    'Watching is free. You add a card at your first bid, but nothing is charged then.',
    'When the show ends you are charged once for everything you won in that show, plus one shipping fee. Everything ships in one box.',
    'If your card is declined, you have 24 hours to fix it. After that the wins are released.',
    'New accounts can have up to $500 in wins and live bids until a first order arrives.',
  ]],
  ['fair', 'Fair giveaways', [
    'Giveaways are always free to enter. There are no paid spins, mystery prizes or paid random spots.',
    'Before entries close we publish a fingerprint of a secret number. After the draw we publish the number, so anyone can check the winner.',
  ]],
  ['legal', 'Terms and privacy', ['[FULL LEGAL TEXT TO BE SUPPLIED BY YOUR LAWYER]']],
];

export default function Rules() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[860px] flex-col gap-6 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <h1 className="text-4xl font-bold tracking-tight">How it works</h1>
        {sections.map(([id, title, paras]) => (
          <section key={id} id={id} className="glass scroll-mt-6 rounded-[24px] p-6">
            <h2 className="mb-2 text-xl font-bold">{title}</h2>
            {paras.map((p) => <p key={p} className="mt-2 text-[15px] text-slate">{p}</p>)}
          </section>
        ))}
        <SiteFooter />
      </div>
    </div>
  );
}
