import { ProfileForm } from '@/components/studio/ProfileForm';
import { requireSeller } from '@/server/studio';

export const metadata = { title: 'Shop profile' };

export default async function StudioSettings() {
  const s = await requireSeller();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Shop profile</h1>
      <ProfileForm init={{ bio: s.bio ?? '', city: s.city, banner: s.banner ?? null }} />
    </div>
  );
}
