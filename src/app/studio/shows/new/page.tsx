import { ShowForm } from '@/components/studio/ShowForm';

export const metadata = { title: 'Plan a show' };

export default function NewShow() {
  const d = new Date(Date.now() + 2 * 86_400_000); d.setMinutes(0, 0, 0);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Plan a show</h1>
      <ShowForm init={{ title: '', format: 'team', startsAt: d.toISOString(), boxNote: '', preset: 'football', customSpots: '', cover: null, spotCount: 0 }} />
    </div>
  );
}
