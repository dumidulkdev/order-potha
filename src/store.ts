import { useSyncExternalStore } from 'react';
import { readAll, writeAll } from './db/db';
import { derive, type Derived } from './lib/core';
import { defaultSettings, type AnyRec, type Data, type Settings } from './lib/types';

export const uid = () => Date.now().toString(36) + '-' + Array.from({ length: 12 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

let all = new Map<string, AnyRec>();
export interface Snap { data: Data; d: Derived; s: Settings }
let snap: Snap;
const subs = new Set<() => void>();

function rebuild() {
  const data: Data = { order: [], payment: [], customer: [], credit: [], product: [], stock: [], money: [], settings: defaultSettings };
  for (const r of all.values()) {
    if (r.kind === 'settings') { data.settings = { ...defaultSettings, ...r }; continue; }
    if (!r.deleted) (data[r.kind] as AnyRec[]).push(r);
  }
  data.product.sort((a, b) => a.name.localeCompare(b.name)); data.customer.sort((a, b) => a.name.localeCompare(b.name));
  snap = { data, d: derive(data), s: data.settings };
}
for (const r of readAll()) all.set(r.id, r);
rebuild();

/** Saves to the phone first; the screen only changes if that worked. */
export function put(...recs: AnyRec[]) {
  const now = Date.now(); const stamped = recs.map(r => ({ ...r, updatedAt: now }) as AnyRec);
  writeAll(stamped); for (const r of stamped) all.set(r.id, r); rebuild(); subs.forEach(f => f());
}
export const remove = (...recs: AnyRec[]) => put(...recs.map(r => ({ ...r, deleted: true }) as AnyRec));
export const setSettings = (x: Partial<Settings>) => put({ ...snap.s, ...x });
/** Brings a backup in. The newer copy of each record wins and nothing already here is deleted. */
export function merge(recs: AnyRec[]) {
  const empty = !snap.data.order.length && !snap.data.customer.length;
  const take = recs.filter(r => { if (!r || typeof r.id !== 'string' || typeof r.kind !== 'string') return false; const mine = all.get(r.id); return !mine || r.updatedAt > mine.updatedAt || (r.kind === 'settings' && empty); });
  if (take.length) { writeAll(take); for (const r of take) all.set(r.id, r); rebuild(); subs.forEach(f => f()); }
  return take.length;
}
export const everything = () => [...all.values()];
export const getSnap = () => snap;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useStore = () => useSyncExternalStore(subscribe, getSnap, getSnap);
export const L = (si: string, en: string) => (snap.s.lang === 'si' ? si : en);
export const nextNo = () => { let n = 0; for (const r of all.values()) if (r.kind === 'order' && r.no > n) n = r.no; return n + 1; };
