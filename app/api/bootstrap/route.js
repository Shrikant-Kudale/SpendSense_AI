import { route, json } from '@/lib/api';
import { publicUser } from '@/lib/auth';
import { loadAll } from '@/lib/context';
import { isDemo } from '@/lib/db';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const GET = route(async ({ user }) => json({ user: publicUser(user), demoMode: isDemo, ...(await loadAll(user._id)) }));
