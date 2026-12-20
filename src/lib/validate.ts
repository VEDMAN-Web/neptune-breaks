import { z } from 'zod';

export const showSchema = z.object({
  title: z.string().trim().min(4).max(80),
  format: z.enum(['team', 'singles']),
  startsAt: z.string().datetime({ offset: true }),
  boxNote: z.string().trim().max(160).default(''),
  preset: z.enum(['football', 'basketball', 'baseball', 'custom', 'none']).default('none'),
  customSpots: z.string().max(3000).default(''),
  cover: z.string().max(400).nullable().default(null),
});

/** Photos must be our own uploads or site pictures, never outside links. */
export const okCover = (u: string | null) => !u || /^\/(img|uploads)\/[\w/.-]+$/.test(u) || /^https:\/\/[\w.-]+\.digitaloceanspaces\.com\//.test(u) || (!!process.env.SPACES_CDN_URL && u.startsWith(process.env.SPACES_CDN_URL));


export const listingSchema = z.object({
  player: z.string().trim().min(2).max(60),
  year: z.coerce.number().int().min(1900).max(2100),
  set: z.string().trim().min(2).max(60),
  extra: z.string().trim().max(60).default(''),
  sport: z.enum(['Basketball', 'Football', 'Baseball', 'Soccer', 'Pokémon', 'Other']),
  grade: z.string().trim().min(2).max(20),
  priceCents: z.coerce.number().int().min(100).max(100_000_000),
  description: z.string().trim().max(1000).default(''),
  photos: z.array(z.string().max(400)).max(8),
  status: z.enum(['active', 'draft']).default('active'),
});
export const titleOf = (b: z.infer<typeof listingSchema>) => `${b.year} ${b.set} ${b.player}${b.extra ? ` ${b.extra}` : ''}`;

