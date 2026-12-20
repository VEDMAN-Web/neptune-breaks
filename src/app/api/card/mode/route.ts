import { ok } from '@/lib/http';
import { stripeEnabled } from '@/server/payments';

export async function GET() {
  return ok({ testMode: !stripeEnabled() });
}
