import type { Parsed } from './lib/parse';
let pending: (Parsed & { raw: string }) | null = null;
/** Hands a read message over to the order form. */
export const setDraft = (p: Parsed & { raw: string }) => { pending = p; };
export const takeDraft = () => { const p = pending; pending = null; return p; };
