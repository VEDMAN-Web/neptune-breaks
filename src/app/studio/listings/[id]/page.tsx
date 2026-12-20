import { notFound } from 'next/navigation';
import { ListingForm } from '@/components/studio/ListingForm';
import { cols, oid } from '@/lib/db';
import { requireSeller } from '@/server/studio';

export const metadata = { title: 'Edit card' };

export default async function EditListing({ params }: { params: Promise<{ id: string }> }) {
  const seller = await requireSeller();
  const id = oid((await params).id);
  const l = id ? await (await cols()).listings.findOne({ _id: id, sellerId: seller._id }) : null;
  if (!l || l.status === 'sold') notFound();
  const extra = l.title.replace(`${l.year} ${l.set} ${l.player}`, '').trim();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Edit card</h1>
      <ListingForm init={{ id: String(l._id), player: l.player, year: String(l.year), set: l.set, extra, sport: l.sport, grade: l.grade, price: (l.priceCents / 100).toFixed(2), description: l.description, photos: l.photos ?? [], status: l.status === 'draft' ? 'draft' : 'active' }} />
    </div>
  );
}
