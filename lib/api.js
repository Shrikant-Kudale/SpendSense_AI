import { NextResponse } from 'next/server';
import { getUser } from './auth';
export const json = (data, status = 200) => NextResponse.json(data, { status });
export class HttpError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
export function route(fn, { auth = true } = {}) {
  return async (req, ctx) => {
    try {
      let user = null;
      if (auth) { user = await getUser(req); if (!user) return json({ error: 'Please sign in again' }, 401); }
      return await fn({ req, user, params: ctx?.params || {} });
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      return json({ error: e.message || 'Something went wrong' }, e.status || 500);
    }
  };
}
export const readBody = async (req) => { try { return await req.json(); } catch { throw new HttpError('Invalid JSON body'); } };
