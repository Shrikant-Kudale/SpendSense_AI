import { crud } from '@/lib/crud';
import { col } from '@/lib/db';
import { sanitizePerson } from '@/lib/sanitizers';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const { PUT, DELETE } = crud('people', sanitizePerson, { onDelete: async (id, user) => (await col('ledger')).deleteMany({ userId: user._id, personId: id }) });
