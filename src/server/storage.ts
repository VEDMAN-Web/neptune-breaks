import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

/**
 * Saves an uploaded photo as a resized WebP and returns its public URL.
 * With SPACES_* settings it goes to DigitalOcean Spaces (needed in production, because the
 * app's own disk is wiped on every deploy). Without them it goes to ./data/uploads for local use.
 */
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'data/uploads');
const MAX_BYTES = 12 * 1024 * 1024;

let s3: S3Client | null = null;
const spaces = () => {
  const { SPACES_KEY, SPACES_SECRET, SPACES_REGION, SPACES_BUCKET } = process.env;
  if (!SPACES_KEY || !SPACES_SECRET || !SPACES_REGION || !SPACES_BUCKET) return null;
  s3 ??= new S3Client({ region: 'us-east-1', endpoint: `https://${SPACES_REGION}.digitaloceanspaces.com`, credentials: { accessKeyId: SPACES_KEY, secretAccessKey: SPACES_SECRET } });
  return { client: s3, bucket: SPACES_BUCKET, region: SPACES_REGION };
};

export async function savePhoto(input: Buffer): Promise<string> {
  if (input.length > MAX_BYTES) throw new Error('Photos must be under 12 MB');
  let out: Buffer;
  try {
    out = await sharp(input).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw new Error('That file is not a photo we can read. Use JPG, PNG, WebP or HEIC.');
  }
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.webp`;
  const sp = spaces();
  if (sp) {
    await sp.client.send(new PutObjectCommand({ Bucket: sp.bucket, Key: `uploads/${name}`, Body: out, ContentType: 'image/webp', ACL: 'public-read', CacheControl: 'public, max-age=31536000, immutable' }));
    return process.env.SPACES_CDN_URL ? `${process.env.SPACES_CDN_URL.replace(/\/$/, '')}/uploads/${name}` : `https://${sp.bucket}.${sp.region}.cdn.digitaloceanspaces.com/uploads/${name}`;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), out);
  return `/uploads/${name}`;
}
