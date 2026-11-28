import { crud } from '@/lib/crud';
import { sanitizeRecurring } from '@/lib/sanitizers';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const { POST } = crud('recurring', sanitizeRecurring);
