// Minimal in-memory Firestore, mirrored to localStorage so it survives a page
// reload. Deliberately as strict as the real SDK where it has bitten us:
// writing `undefined` throws, and updateDoc on a missing document throws.
const KEY = '__e2e_firestore';

export class Timestamp {
  constructor(seconds, nanoseconds = 0) { this.seconds = seconds; this.nanoseconds = nanoseconds; }
  static fromDate(d) { return new Timestamp(Math.floor(d.getTime() / 1000)); }
  static now() { return Timestamp.fromDate(new Date()); }
  toDate() { return new Date(this.seconds * 1000); }
  toMillis() { return this.seconds * 1000; }
}

const isTs = (v) => v instanceof Timestamp;
const encode = (v) => isTs(v) ? { __ts: v.seconds }
  : Array.isArray(v) ? v.map(encode)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encode(x)])) : v;
const decode = (v) => Array.isArray(v) ? v.map(decode)
  : v && typeof v === 'object' ? ('__ts' in v ? new Timestamp(v.__ts) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]))) : v;

const load = () => JSON.parse(localStorage.getItem(KEY) || '{}');
const save = (s) => localStorage.setItem(KEY, JSON.stringify(s));

const OP = Symbol('op');
export const serverTimestamp = () => ({ [OP]: 'now' });
export const increment = (n) => ({ [OP]: 'inc', n });
export const deleteField = () => ({ [OP]: 'del' });

function assertNoUndefined(v, path) {
  if (v === undefined) throw new Error(`Unsupported field value: undefined (${path})`);
  if (v && typeof v === 'object' && !isTs(v) && !v[OP]) for (const [k, x] of Object.entries(v)) assertNoUndefined(x, `${path}.${k}`);
}
function assign(target, dotted, v) {
  const keys = dotted.split('.');
  const last = keys.pop();
  let o = target;
  for (const k of keys) o = o[k] ??= {};
  if (v?.[OP] === 'del') delete o[last];
  else if (v?.[OP] === 'now') o[last] = encode(Timestamp.now());
  else if (v?.[OP] === 'inc') o[last] = (o[last] || 0) + v.n;
  else o[last] = encode(v);
}

let seq = 0;
const newId = () => `e2e_${Date.now().toString(36)}_${seq++}`;
export const getFirestore = () => ({});
export const collection = (_db, name) => ({ name });
export const doc = (a, name, id) => id !== undefined ? { col: name, id } : { col: a.name, id: newId() };
export const where = (field, op, value) => ({ field, op, value });
export const limit = (n) => ({ limit: n });
export const query = (col, ...cons) => ({ name: col.name, cons });

const snap = (id, data) => ({ id, exists: () => data !== undefined, data: () => decode(data) });
export async function getDoc(ref) { return snap(ref.id, load()[ref.col]?.[ref.id]); }
export async function getDocs(q) {
  let rows = Object.entries(load()[q.name] || {});
  for (const c of q.cons || []) {
    if (c.limit) { rows = rows.slice(0, c.limit); continue; }
    if (c.op !== '==') throw new Error(`mock: unsupported op ${c.op}`);
    rows = rows.filter(([, d]) => d[c.field] === c.value);
  }
  return { docs: rows.map(([id, d]) => snap(id, d)) };
}
export async function setDoc(ref, data, opts) {
  assertNoUndefined(data, ref.col);
  const s = load();
  const target = opts?.merge ? (s[ref.col]?.[ref.id] || {}) : {};
  for (const [k, v] of Object.entries(data)) assign(target, k, v);
  (s[ref.col] ??= {})[ref.id] = target;
  save(s);
}
export async function addDoc(col, data) { const ref = doc(col); await setDoc(ref, data); return ref; }
export async function updateDoc(ref, data) {
  assertNoUndefined(data, ref.col);
  const s = load();
  const target = s[ref.col]?.[ref.id];
  if (!target) throw new Error(`No document to update: ${ref.col}/${ref.id}`);
  for (const [k, v] of Object.entries(data)) assign(target, k, v);
  save(s);
}
export async function deleteDoc(ref) { const s = load(); delete s[ref.col]?.[ref.id]; save(s); }
