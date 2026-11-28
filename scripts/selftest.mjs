// Quick offline self-test of the pure logic (no DB / network): node scripts/selftest.mjs
import assert from 'node:assert/strict';
import { computeSplit } from '../lib/split.js';
import { parseNotification } from '../lib/parse.js';
import { nextDate, occurrences } from '../lib/recurrence.js';
import { guessCategory } from '../lib/constants.js';
import { forecastSpending } from '../lib/ml.js';
import { addDays } from '../lib/dates.js';

let r = computeSplit(100, 'equal', [{ personId: 'me' }, { personId: 'a' }, { personId: 'b' }]);
assert.equal(r.ok, true); assert.equal(Math.round(r.participants.reduce((s, p) => s + p.amount, 0) * 100), 10000);
assert.equal(computeSplit(100, 'percent', [{ value: 60 }, { value: 30 }]).ok, false);
r = computeSplit(900, 'shares', [{ value: 2 }, { value: 1 }]); assert.deepEqual(r.participants.map((p) => p.amount), [600, 300]);
assert.equal(computeSplit(500, 'exact', [{ value: 200 }, { value: 300 }]).ok, true);

let p = parseNotification('Rs.2,000.00 debited from A/c XX1234 to SWIGGY via UPI'); assert.equal(p.type, 'expense'); assert.equal(p.amount, 2000); assert.equal(p.category, 'Food & Dining');
p = parseNotification('INR 5,000 credited to your A/c XX1234 by SALARY ACME'); assert.equal(p.type, 'income'); assert.equal(p.amount, 5000); assert.equal(p.category, 'Salary');
assert.equal(parseNotification('Your OTP is 123456'), null);

assert.equal(nextDate('2026-01-31', 'monthly', 31), '2026-02-28'); assert.equal(nextDate('2026-02-28', 'monthly', 31), '2026-03-31');
assert.equal(occurrences({ active: true, nextDate: '2026-01-01', startDate: '2026-01-01', frequency: 'weekly' }, '2026-01-01', '2026-01-29').length, 5);
assert.equal(guessCategory('Uber to airport'), 'Transport');

const today = '2026-11-28', ex = [];
for (let i = 90; i >= 0; i--) { const d = addDays(today, -i); ex.push({ type: 'expense', amount: 200 + (i % 7) * 50, date: d, category: 'Food & Dining' }); }
const f = forecastSpending(ex, today); assert.equal(f.enough, true); assert.ok(f.next30 > 0); assert.ok(f.models.length >= 3);
console.log('selftest ok · best model:', f.best, '· next30:', f.next30);
