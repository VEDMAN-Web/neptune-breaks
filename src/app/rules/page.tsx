import Link from 'next/link';
import { pageMeta } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';

export async function generateMetadata() { return pageMeta('rules', '/rules'); }

const sections: Array<[string, string, string[]]> = [
  ['bidding', 'Bidding rules', [
    'A bid is a promise to pay. The highest bid when the clock reaches zero wins.',
    'Bids are handled in the order the server receives them, so two people can never win the same item.',
    'A bid in the last 5 seconds puts the clock back to 5 seconds, so nobody can snipe you at the buzzer. Sudden-death items are marked and never add time.',
    'A max bid lets us bid for you, one step at a time and only as high as needed. Nobody sees your max. Sellers can never bid in their own shows.',
  ]],
  ['charges', 'When am I charged?', [
    'Watching is free. You save a card with your first bid, and nothing is charged then.',
    'When the show ends you are charged once for everything you won in that show, plus one shipping fee. Everything ships in one box.',
    'If your card is declined, you have 24 hours to fix it. After that the wins are released.',
    'New accounts can have up to $500 in wins and live bids until a first order arrives.',
  ]],
  ['fair', 'Fair giveaways', [
    'Giveaways are always free to enter. Paid spins, mystery prizes and paid random spots are banned.',
    'Before entries close we publish a fingerprint of a secret number. After the draw we publish the number itself, so anyone can run the check and get the same winner.',
  ]],
  ['shipping', 'Shipping', [
    'Everything you win or buy from one seller in one show ships together in one box, with one shipping fee.',
    'You get a tracking number as soon as the seller adds it.',
  ]],
  ['sellers', 'Seller agreement', ['[SELLER AGREEMENT TEXT TO BE SUPPLIED BY YOUR LAWYER]']],
  ['terms', 'Terms', ['[TERMS TEXT TO BE SUPPLIED BY YOUR LAWYER]']],
  ['privacy', 'Privacy', ['[PRIVACY TEXT TO BE SUPPLIED BY YOUR LAWYER]']],
];

export default function Rules() {
  return (
    <Shell page="rules">
      <div className="lg mx-auto flex max-w-[860px] flex-col gap-6 px-4 sm:px-8">
        <h1 className="text-4xl font-bold">Bidding rules, in plain English</h1>
        <p className="text-slate" style={{ textAlign: 'left' }}>Read this once and you know how every bid, charge and box works here. New to breaks? Start with <Link href="/how-card-breaks-work" className="font-semibold">how card breaks work</Link>.</p>
        {sections.map(([id, title, paras]) => (
          <section key={id} id={id} className="glass scroll-mt-6 rounded-[24px] p-6">
            <h2 className="mb-2 text-xl font-bold">{title}</h2>
            {paras.map((p) => <p key={p} className="mt-2 text-[15px] text-slate">{p}</p>)}
          </section>
        ))}
      </div>
    </Shell>
  );
}
