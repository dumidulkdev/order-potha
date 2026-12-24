// Browser stand-in, used only to look at the screens during development.
import type { AnyRec } from '../lib/types';
const KEY = 'orderpotha';
const load = (): Record<string, AnyRec> => JSON.parse(globalThis.localStorage?.getItem(KEY) || '{}');
export const readAll = (): AnyRec[] => Object.values(load());
export const writeAll = (recs: AnyRec[]) => { const m = load(); for (const r of recs) m[r.id] = r; globalThis.localStorage?.setItem(KEY, JSON.stringify(m)); };
