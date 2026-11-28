import { route, json } from '@/lib/api';
import { signToken } from '@/lib/auth';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
// Long-lived token for the Android app / automations (used as `Authorization: Bearer <token>`).
export const POST = route(async ({ user }) => json({ token: await signToken(user._id, '365d', 'device') }));
