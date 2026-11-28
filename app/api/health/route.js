import { json } from '@/lib/api';
import { isDemo } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function GET() {
  return json({ ok: true, database: isDemo ? 'in-memory (set MONGODB_URI)' : 'mongodb', authSecretSet: !!process.env.AUTH_SECRET, ai: process.env.OPENAI_COMPAT_BASE_URL ? 'free-router + pollinations' : 'pollinations', time: new Date().toISOString() });
}
