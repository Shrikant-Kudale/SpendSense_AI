import { crud } from '@/lib/crud';
import { sanitizePerson } from '@/lib/sanitizers';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const { POST } = crud('people', sanitizePerson);
