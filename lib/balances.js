// Positive balance = that person owes you. Negative = you owe them.
export function balances(people, expenses, ledger) {
  const b = {};
  people.forEach((p) => (b[p._id] = 0));
  for (const e of expenses) {
    if (e.type !== 'expense' || !e.participants?.length) continue;
    if (!e.paidBy || e.paidBy === 'me') {
      for (const p of e.participants) if (p.personId && p.personId !== 'me' && p.personId !== 'guest' && b[p.personId] !== undefined) b[p.personId] += p.amount;
    } else if (b[e.paidBy] !== undefined) {
      const me = e.participants.find((p) => p.personId === 'me');
      if (me) b[e.paidBy] -= me.amount;
    }
  }
  for (const l of ledger) if (b[l.personId] !== undefined) b[l.personId] += l.direction === 'given' ? l.amount : -l.amount;
  Object.keys(b).forEach((k) => (b[k] = Math.round(b[k] * 100) / 100));
  return b;
}
