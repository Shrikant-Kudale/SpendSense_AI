import { guessCategory } from './constants';
const NUM = '([0-9][0-9,]*(?:\\.[0-9]{1,2})?)';
/** Parse a bank / UPI SMS or push-notification into a transaction (regex engine, India-first, offline & instant). */
export function parseNotification(raw = '') {
  const text = String(raw).replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const low = text.toLowerCase();
  if (/\b(otp|one time password|verification code)\b/.test(low) && !/(debited|credited)/.test(low)) return null;
  const am = text.match(new RegExp(`(?:rs\\.?|inr|₹)\\s*${NUM}`, 'i')) || text.match(new RegExp(`${NUM}\\s*(?:rs\\.?|inr|₹)`, 'i'));
  if (!am) return null;
  const amount = parseFloat(am[1].replace(/,/g, ''));
  if (!(amount > 0)) return null;
  const credit = /\b(credited|received|deposited|refund(?:ed)?|cashback|salary|added to|credit of)\b/.test(low);
  const debit = /\b(debited|spent|paid|withdrawn|sent|purchase|payment of|deducted|transferred|charged|debit of)\b/.test(low);
  if (!credit && !debit) return null;
  let type = credit ? 'income' : 'expense';
  if (credit && debit) { const ci = low.search(/credited|received|deposited|refund|cashback|salary|added to|credit of/), di = low.search(/debited|spent|paid|withdrawn|sent|purchase|payment of|deducted|transferred|charged|debit of/); type = ci <= di ? 'income' : 'expense'; }
  let m = text.match(/(?:\bat|\bto|\bby|towards|\bfrom|VPA|Info[:\-]?|merchant[:\-]?)\s+([A-Za-z0-9][A-Za-z0-9&@._\- ]{1,32}?)(?=\s+(?:on|via|ref|upi|avl|bal|a\/c|acct|ac|for|using|\.|,)|[.,]|$)/i);
  let merchant = m ? m[1].trim().replace(/@.*/, '') : '';
  if (/^(your|a\/c|account|xx|acct)/i.test(merchant)) merchant = '';
  const description = merchant || (type === 'income' ? 'Credit alert' : 'Debit alert');
  const method = /upi/.test(low) ? 'UPI' : /\bcard\b/.test(low) ? 'Card' : /neft|imps|rtgs/.test(low) ? 'Bank transfer' : 'Bank transfer';
  return { type, amount, description, category: (() => { const c = guessCategory(description, type); return c === "Other" || c === "Other Income" ? guessCategory(text, type) : c; })(), method, notes: `Auto-captured: ${text.slice(0, 160)}` };
}
