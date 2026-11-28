import crypto from 'crypto';
const uri = process.env.MONGODB_URI;
export const isDemo = !uri;
export const uid = () => crypto.randomUUID();

class MemCursor {
  constructor(a) { this.a = a; }
  sort(spec) { const [k, d] = Object.entries(spec)[0]; this.a.sort((x, y) => (x[k] > y[k] ? 1 : x[k] < y[k] ? -1 : 0) * d); return this; }
  limit(n) { this.a = this.a.slice(0, n); return this; }
  async toArray() { return this.a.map((x) => structuredClone(x)); }
}
// Zero-config in-memory collection (local preview only; data resets on restart). Mirrors the subset of the Mongo API used here.
class MemCollection {
  constructor(name) { const s = (globalThis.__memdb ||= {}); this.rows = s[name] ||= []; }
  match(r, f) { return Object.entries(f).every(([k, v]) => (v && typeof v === 'object' && '$in' in v ? v.$in.includes(r[k]) : r[k] === v)); }
  find(f = {}) { return new MemCursor(this.rows.filter((r) => this.match(r, f)).map((r) => structuredClone(r))); }
  async findOne(f) { const r = this.rows.find((r) => this.match(r, f)); return r ? structuredClone(r) : null; }
  async insertOne(doc) { this.rows.push(structuredClone(doc)); return { insertedId: doc._id }; }
  async insertMany(docs) { docs.forEach((d) => this.rows.push(structuredClone(d))); return { insertedCount: docs.length }; }
  async updateOne(f, u) { const r = this.rows.find((r) => this.match(r, f)); if (r) Object.assign(r, u.$set || {}); return { matchedCount: r ? 1 : 0 }; }
  async deleteOne(f) { const i = this.rows.findIndex((r) => this.match(r, f)); if (i >= 0) this.rows.splice(i, 1); return { deletedCount: i >= 0 ? 1 : 0 }; }
  async deleteMany(f) { const keep = this.rows.filter((r) => !this.match(r, f)); const n = this.rows.length - keep.length; this.rows.length = 0; this.rows.push(...keep); return { deletedCount: n }; }
}

async function mongoDb() {
  if (!globalThis.__mongoP) {
    const { MongoClient } = await import('mongodb');
    globalThis.__mongoP = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 }).connect().then(async (c) => {
      const db = c.db(process.env.MONGODB_DB || 'spendsense');
      await Promise.all([
        db.collection('users').createIndex({ email: 1 }, { unique: true }),
        db.collection('expenses').createIndex({ userId: 1, date: -1 }),
        db.collection('expenses').createIndex({ userId: 1, fingerprint: 1 }, { sparse: true }),
      ]).catch(() => {});
      return db;
    }).catch((e) => { globalThis.__mongoP = null; throw new Error('Could not connect to MongoDB: ' + e.message); });
  }
  return globalThis.__mongoP;
}
export async function col(name) { return isDemo ? new MemCollection(name) : (await mongoDb()).collection(name); }
