import { crud } from '@/lib/crud';
import { sanitizeBudget } from '@/lib/sanitizers';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const { POST } = crud('budgets', sanitizeBudget);
