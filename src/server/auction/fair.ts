import { createHash, createHmac, randomBytes } from 'node:crypto';

/**
 * Provably fair giveaway draws (B11: free entry, no purchase needed).
 *
 * 1. When a giveaway opens, the server picks a secret random seed and publishes
 *    commitment = sha256(seed). The seed can't be changed later without the hash changing.
 * 2. Entries close. The list of entrant ids (in entry order) is hashed → entriesHash.
 * 3. winnerIndex = HMAC-SHA256(seed, `${giveawayId}:${entriesHash}`) as a 256-bit number mod N.
 * 4. The seed is revealed. Anyone can recompute steps 1 to 3 and get the same winner.
 *
 * This is for FREE giveaways only. Paid-chance mechanics (spins, mystery outcomes) are
 * out of scope by PRD rule L1 until a US gaming lawyer signs off.
 */
export function newSeed(): string {
  return randomBytes(32).toString('hex');
}

export function commitmentFor(seed: string): string {
  return createHash('sha256').update(seed).digest('hex');
}

export function hashEntries(userIds: string[]): string {
  return createHash('sha256').update(userIds.join(',')).digest('hex');
}

export function pickWinnerIndex(seed: string, giveawayId: string, entriesHash: string, entrantCount: number): number {
  if (entrantCount <= 0) throw new Error('No entrants');
  const digest = createHmac('sha256', seed).update(`${giveawayId}:${entriesHash}`).digest('hex');
  return Number(BigInt(`0x${digest}`) % BigInt(entrantCount));
}

export function verifyDraw(input: {
  seed: string; commitment: string; giveawayId: string; entrantIds: string[]; winnerIndex: number;
}): { commitmentOk: boolean; entriesHash: string; expectedIndex: number; ok: boolean } {
  const commitmentOk = commitmentFor(input.seed) === input.commitment;
  const entriesHash = hashEntries(input.entrantIds);
  const expectedIndex = pickWinnerIndex(input.seed, input.giveawayId, entriesHash, input.entrantIds.length);
  return { commitmentOk, entriesHash, expectedIndex, ok: commitmentOk && expectedIndex === input.winnerIndex };
}
