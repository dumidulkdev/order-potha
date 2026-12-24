import { openDatabaseSync } from 'expo-sqlite';
import type { AnyRec } from '../lib/types';

const db = openDatabaseSync('orderpotha.db');
db.execSync(`PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, json TEXT NOT NULL, updated_at INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, dirty INTEGER NOT NULL DEFAULT 1);
CREATE INDEX IF NOT EXISTS records_dirty ON records (dirty);`);

export const readAll = (): AnyRec[] => db.getAllSync<{ json: string }>('SELECT json FROM records').map(r => JSON.parse(r.json));
/** All or nothing: an order and its advance payment are never half saved. `dirty` marks rows a future sync still has to upload. */
export const writeAll = (recs: AnyRec[]) => db.withTransactionSync(() => {
  for (const r of recs) db.runSync('INSERT INTO records (id, kind, json, updated_at, deleted, dirty) VALUES (?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, json=excluded.json, updated_at=excluded.updated_at, deleted=excluded.deleted, dirty=1', [r.id, r.kind, JSON.stringify(r), r.updatedAt, r.deleted ? 1 : 0]);
});
