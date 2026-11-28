const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
/**
 * computeSplit(total, mode, participants)
 *  mode: 'equal' | 'percent' | 'shares' | 'exact'
 *  participants: [{ personId: 'me' | <id> | 'guest', name, value }]  (value = percent / weight / exact amount)
 * Returns { ok, error, participants: [{..., amount}] } where amounts always add up to total exactly.
 */
export function computeSplit(total, mode, participants) {
  total = Number(total);
  const n = participants.length;
  if (!(total > 0)) return { ok: false, error: 'Enter an amount first', participants };
  if (n < 2) return { ok: false, error: 'Pick at least two people to split with', participants };
  let amounts;
  if (mode === 'equal') amounts = participants.map(() => total / n);
  else if (mode === 'percent') {
    const sum = participants.reduce((s, p) => s + (Number(p.value) || 0), 0);
    if (Math.abs(sum - 100) > 0.01) return { ok: false, error: `Percentages add up to ${r2(sum)}%, they must total 100%`, participants };
    amounts = participants.map((p) => (total * (Number(p.value) || 0)) / 100);
  } else if (mode === 'shares') {
    const sum = participants.reduce((s, p) => s + (Number(p.value) || 0), 0);
    if (!(sum > 0)) return { ok: false, error: 'Shares must be greater than zero', participants };
    amounts = participants.map((p) => (total * (Number(p.value) || 0)) / sum);
  } else if (mode === 'exact') {
    const sum = participants.reduce((s, p) => s + (Number(p.value) || 0), 0);
    if (Math.abs(sum - total) > 0.01) return { ok: false, error: `Amounts add up to ${r2(sum)}, the bill is ${r2(total)}`, participants };
    amounts = participants.map((p) => Number(p.value) || 0);
  } else return { ok: false, error: 'Unknown split mode', participants };
  amounts = amounts.map(r2);
  const diff = r2(total - amounts.reduce((s, a) => s + a, 0));
  if (diff !== 0) amounts[0] = r2(amounts[0] + diff);
  return { ok: true, participants: participants.map((p, i) => ({ ...p, amount: amounts[i] })) };
}
