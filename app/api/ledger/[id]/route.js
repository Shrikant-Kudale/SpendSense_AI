import { crud } from '@/lib/crud';
import { sanitizeLedger } from '@/lib/sanitizers';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const { PUT, DELETE } = crud('ledger', sanitizeLedger);
