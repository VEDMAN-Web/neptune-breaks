import { RulesForm } from '@/components/admin/RulesForm';
import { cols, rules } from '@/lib/db';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Fees & rules' };

export default async function Rules() {
  await requireAdmin();
  const [r, doc] = await Promise.all([rules(), (await cols()).settings.findOne({ _id: 'rules' })]);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Fees &amp; rules</h1>
      <RulesForm init={r} updated={doc ? `${doc.updatedAt.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} by ${doc.updatedBy}` : null} />
    </div>
  );
}
