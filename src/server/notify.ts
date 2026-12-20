import type { Server } from 'socket.io';
import { cols, ObjectId, type Notice } from '@/lib/db';
import { sendEmail } from '@/lib/mail';

const g = globalThis as unknown as { __nbIo?: Server };
export const setIo = (io: Server) => { g.__nbIo = io; };

type NoticeInput = Pick<Notice, 'kind' | 'title' | 'body' | 'href'>;

/**
 * Saves an in-app notification for each user, pushes it live if they are online,
 * and emails it when `email` is true and the user hasn't turned email alerts off.
 */
export async function notify(userIds: Array<ObjectId | string>, n: NoticeInput, opts: { email?: boolean } = {}) {
  if (!userIds.length) return;
  const c = await cols();
  const ids = [...new Set(userIds.map(String))].map((id) => new ObjectId(id));
  const now = new Date();
  const docs: Notice[] = ids.map((userId) => ({ _id: new ObjectId(), userId, ...n, readAt: null, createdAt: now }));
  await c.notices.insertMany(docs);
  for (const d of docs) g.__nbIo?.to(`user:${String(d.userId)}`).emit('notice', { title: d.title, body: d.body, href: d.href, kind: d.kind });
  if (!opts.email) return;
  const base = process.env.PUBLIC_URL || 'http://localhost:3000';
  const users = await c.users.find({ _id: { $in: ids }, emailAlerts: { $ne: false } }).project<{ email: string }>({ email: 1 }).toArray();
  await Promise.allSettled(users.map((u) => sendEmail(u.email, n.title, `${n.body}\n\n${base}${n.href}`)));
}
