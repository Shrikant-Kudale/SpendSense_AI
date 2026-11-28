import { route, json, readBody, HttpError } from './api';
import { col, uid } from './db';
/** Tiny CRUD factory. `sanitize(body, user, existing)` returns the fields to store (or throws HttpError). */
export function crud(name, sanitize, { onDelete } = {}) {
  const POST = route(async ({ req, user }) => {
    const doc = { _id: uid(), userId: user._id, createdAt: new Date().toISOString(), ...(await sanitize(await readBody(req), user, null)) };
    await (await col(name)).insertOne(doc);
    return json(doc, 201);
  });
  const PUT = route(async ({ req, user, params }) => {
    const c = await col(name);
    const existing = await c.findOne({ _id: params.id, userId: user._id });
    if (!existing) throw new HttpError('Not found', 404);
    const next = { ...existing, ...(await sanitize(await readBody(req), user, existing)) };
    await c.updateOne({ _id: params.id, userId: user._id }, { $set: next });
    return json(next);
  });
  const DELETE = route(async ({ user, params }) => {
    const c = await col(name);
    const r = await c.deleteOne({ _id: params.id, userId: user._id });
    if (!r.deletedCount) throw new HttpError('Not found', 404);
    if (onDelete) await onDelete(params.id, user);
    return json({ ok: true });
  });
  return { POST, PUT, DELETE };
}
export const str = (v, n = 80) => String(v ?? '').trim().slice(0, n);
export const num = (v, label = 'Amount') => { const n = Math.round(Number(v) * 100) / 100; if (!(n > 0)) throw new HttpError(`${label} must be greater than zero`); return n; };
