import { ListingForm } from '@/components/studio/ListingForm';

export const metadata = { title: 'List a card' };

export default function NewListing() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">List a card</h1>
      <ListingForm init={{ player: '', year: String(new Date().getFullYear()), set: '', extra: '', sport: 'Basketball', grade: 'PSA 10', price: '', description: '', photos: [], status: 'active' }} />
    </div>
  );
}
