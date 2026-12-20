import { notFound } from 'next/navigation';
import { ShowForm } from '@/components/studio/ShowForm';
import { cols, oid } from '@/lib/db';
import { requireSeller } from '@/server/studio';

export const metadata = { title: 'Edit show' };

export default async function EditShow({ params }: { params: Promise<{ id: string }> }) {
  const seller = await requireSeller();
  const id = oid((await params).id);
  const s = id ? await (await cols()).shows.findOne({ _id: id, sellerId: seller._id }) : null;
  if (!s || s.status !== 'scheduled') notFound();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Edit show</h1>
      <ShowForm init={{ id: String(s._id), title: s.title, format: s.format, startsAt: s.startsAt.toISOString(), boxNote: s.boxNote, preset: 'none', customSpots: '', cover: s.cover ?? null, spotCount: s.spots.length }} />
    </div>
  );
}
