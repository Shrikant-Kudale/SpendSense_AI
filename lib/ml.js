// Pure-JS machine learning for expense forecasting & anomaly detection (no native deps, runs on Vercel).
import { addDays, parseISO } from './dates';
import { dailySeries, r2, sum } from './stats';

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mean = (a) => (a.length ? sum(a) / a.length : 0);
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---------- Random Forest regressor (bagged CART trees, variance reduction) ----------
function buildTree(X, y, idx, depth, maxDepth, minLeaf, mtry, rand) {
  const val = mean(idx.map((i) => y[i]));
  if (depth >= maxDepth || idx.length < minLeaf * 2) return { leaf: true, val };
  const nf = X[0].length;
  const feats = [...Array(nf).keys()].sort(() => rand() - 0.5).slice(0, mtry);
  let best = null;
  const total = sum(idx.map((i) => (y[i] - val) ** 2));
  for (const f of feats) {
    const vals = [...new Set(idx.map((i) => X[i][f]))].sort((a, b) => a - b);
    for (let k = 0; k < vals.length - 1; k++) {
      const thr = (vals[k] + vals[k + 1]) / 2;
      const L = idx.filter((i) => X[i][f] <= thr), R = idx.filter((i) => X[i][f] > thr);
      if (L.length < minLeaf || R.length < minLeaf) continue;
      const lm = mean(L.map((i) => y[i])), rm = mean(R.map((i) => y[i]));
      const sse = sum(L.map((i) => (y[i] - lm) ** 2)) + sum(R.map((i) => (y[i] - rm) ** 2));
      if (!best || sse < best.sse) best = { f, thr, sse, L, R };
    }
  }
  if (!best || best.sse >= total - 1e-9) return { leaf: true, val };
  return { f: best.f, thr: best.thr, l: buildTree(X, y, best.L, depth + 1, maxDepth, minLeaf, mtry, rand), r: buildTree(X, y, best.R, depth + 1, maxDepth, minLeaf, mtry, rand) };
}
const predTree = (t, x) => (t.leaf ? t.val : x[t.f] <= t.thr ? predTree(t.l, x) : predTree(t.r, x));
export class RandomForest {
  constructor({ trees = 60, maxDepth = 5, minLeaf = 3, seed = 42 } = {}) { Object.assign(this, { nTrees: trees, maxDepth, minLeaf, seed, forest: [] }); }
  fit(X, y) {
    const rand = rng(this.seed), n = X.length, mtry = Math.max(1, Math.round(Math.sqrt(X[0].length)));
    this.forest = [];
    for (let t = 0; t < this.nTrees; t++) {
      const idx = Array.from({ length: n }, () => Math.floor(rand() * n));
      this.forest.push(buildTree(X, y, idx, 0, this.maxDepth, this.minLeaf, mtry + 1, rand));
    }
    return this;
  }
  predict(x) { return Math.max(0, mean(this.forest.map((t) => predTree(t, x)))); }
}

// ---------- Ridge regression (closed form via Gaussian elimination) ----------
export class Ridge {
  constructor(lambda = 1) { this.lambda = lambda; }
  fit(X, y) {
    const n = X.length, d = X[0].length;
    this.mu = Array(d).fill(0); this.sd = Array(d).fill(1);
    for (let j = 0; j < d; j++) { this.mu[j] = mean(X.map((r) => r[j])); this.sd[j] = Math.sqrt(mean(X.map((r) => (r[j] - this.mu[j]) ** 2))) || 1; }
    const Z = X.map((r) => [1, ...r.map((v, j) => (v - this.mu[j]) / this.sd[j])]);
    const k = d + 1, A = Array.from({ length: k }, () => Array(k + 1).fill(0));
    for (let i = 0; i < n; i++) for (let a = 0; a < k; a++) { for (let b = 0; b < k; b++) A[a][b] += Z[i][a] * Z[i][b]; A[a][k] += Z[i][a] * y[i]; }
    for (let a = 1; a < k; a++) A[a][a] += this.lambda;
    for (let c = 0; c < k; c++) {
      let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      const piv = A[c][c] || 1e-9;
      for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c] / piv; for (let b = c; b <= k; b++) A[r][b] -= f * A[c][b]; }
    }
    this.w = A.map((row, i) => row[k] / (row[i] || 1e-9));
    return this;
  }
  predict(x) { return Math.max(0, this.w[0] + sum(x.map((v, j) => this.w[j + 1] * ((v - this.mu[j]) / this.sd[j])))); }
}

// ---------- Feature engineering on the daily spend series ----------
function feats(dateStr, hist) {
  const d = parseISO(dateStr), n = hist.length, g = (k) => (n - k >= 0 ? hist[n - k] : 0);
  const dow = d.getDay(), dom = d.getDate();
  return [dow, dom, dow === 0 || dow === 6 ? 1 : 0, dom <= 3 ? 1 : 0, g(1), g(7), mean(hist.slice(-7)), mean(hist.slice(-14)), mean(hist.slice(-30))];
}
function dataset(dates, vals, start = 14) {
  const X = [], y = [];
  for (let i = start; i < vals.length; i++) { X.push(feats(dates[i], vals.slice(0, i))); y.push(vals[i]); }
  return { X, y };
}
function recursive(model, dates, vals, horizonDates) {
  const hist = [...vals], out = [];
  for (const d of horizonDates) { const p = model.predict(feats(d, hist)); hist.push(p); out.push(p); }
  return out;
}
function dowMean(vals, dates) {
  const b = Array.from({ length: 7 }, () => []);
  vals.forEach((v, i) => b[parseISO(dates[i]).getDay()].push(v));
  return b.map((a) => mean(a));
}
function runModels(dates, vals, horizonDates) {
  const out = {};
  const { X, y } = dataset(dates, vals);
  if (X.length >= 8) {
    out['Random Forest'] = recursive(new RandomForest({ trees: 50, maxDepth: 5 }).fit(X, y), dates, vals, horizonDates);
    out['Ridge Regression'] = recursive(new Ridge(5).fit(X, y), dates, vals, horizonDates);
  }
  let lvl = vals[0] || 0; for (const v of vals) lvl = 0.25 * v + 0.75 * lvl;
  out['Exponential Smoothing'] = horizonDates.map(() => lvl);
  const dm = dowMean(vals, dates);
  out['Weekday Seasonal'] = horizonDates.map((d) => dm[parseISO(d).getDay()]);
  return out;
}
const maeOf = (a, b) => mean(a.map((v, i) => Math.abs(v - b[i])));
const rmseOf = (a, b) => Math.sqrt(mean(a.map((v, i) => (v - b[i]) ** 2)));

export function forecastSpending(expenses, today, horizon = 30) {
  const spends = expenses.filter((e) => e.type === 'expense');
  if (!spends.length) return { enough: false, daysOfData: 0, message: 'Add some expenses to unlock forecasting.' };
  const first = spends.map((e) => e.date).sort()[0];
  const from = first < addDays(today, -180) ? addDays(today, -180) : first;
  const series = dailySeries(spends, from, today);
  const dates = series.map((s) => s.date), vals = series.map((s) => s.value);
  const daysOfData = dates.length;
  const horizonDates = Array.from({ length: horizon }, (_, i) => addDays(today, i + 1));
  if (daysOfData < 28) {
    const avg = mean(vals);
    return { enough: false, daysOfData, message: `Need about 4 weeks of history for ML models (you have ${daysOfData} days). Showing a simple average for now.`, series, forecast: horizonDates.map((d) => ({ date: d, value: r2(avg) })), next30: r2(avg * horizon), best: 'Average', models: [] };
  }
  // Backtest: hold out the last 14 days, train on earlier data, score each model.
  const hold = 14, trainD = dates.slice(0, -hold), trainV = vals.slice(0, -hold), testD = dates.slice(-hold), testV = vals.slice(-hold);
  const bt = runModels(trainD, trainV, testD);
  const scores = Object.entries(bt).map(([name, pred]) => ({ name, mae: r2(maeOf(testV, pred)), rmse: r2(rmseOf(testV, pred)) })).sort((a, b) => a.mae - b.mae);
  const full = runModels(dates, vals, horizonDates);
  const best = scores[0].name;
  const top = scores.slice(0, 2).map((s) => full[s.name]);
  const ensemble = horizonDates.map((_, i) => mean(top.map((t) => t[i])));
  const models = scores.map((s) => ({ ...s, next30: r2(sum(full[s.name])), forecast: full[s.name].map(r2) }));
  const chosen = ensemble.map(r2);
  return {
    enough: true, daysOfData, best, ensembleOf: scores.slice(0, 2).map((s) => s.name), models,
    series: series.slice(-45), forecast: horizonDates.map((d, i) => ({ date: d, value: chosen[i] })),
    next30: r2(sum(chosen)), baselineDailyAvg: r2(mean(vals.slice(-30))), backtestDays: hold,
  };
}

// Robust anomaly detection: median / MAD z-score within each category (needs >= 5 samples).
export function detectAnomalies(expenses, limit = 8) {
  const out = [], byCat = {};
  expenses.filter((e) => e.type === 'expense').forEach((e) => (byCat[e.category] ||= []).push(e));
  for (const [cat, list] of Object.entries(byCat)) {
    if (list.length < 5) continue;
    const vals = list.map((e) => e.myShare ?? e.amount), med = median(vals), mad = median(vals.map((v) => Math.abs(v - med))) || mean(vals) * 0.25 || 1;
    for (const e of list) { const v = e.myShare ?? e.amount, z = (0.6745 * (v - med)) / mad; if (z > 3.5 && v > med * 1.8) out.push({ id: e._id, date: e.date, description: e.description, category: cat, amount: v, typical: r2(med), score: r2(z) }); }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
