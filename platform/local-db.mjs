import { DatabaseSync } from 'node:sqlite';
import { readFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildExamSeedSQL } from './question-seeds.mjs';

/** Node24 adapter for the D1 prepare/bind/first/all/run/batch contract. */
export async function openLocalDatabase(filename = fileURLToPath(new URL('../.tmp/platform.sqlite', import.meta.url)), { migrate = true } = {}) {
  if (filename !== ':memory:') await mkdir(dirname(filename), { recursive: true });
  const sqlite = new DatabaseSync(filename);
  sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
  if (migrate) {
    for (const file of ['schema.sql','auth-v13.sql','exams.sql','news-schema.sql','news-training.sql']) {
      sqlite.exec(await readFile(new URL(file, import.meta.url), 'utf8'));
    }
    sqlite.exec(buildExamSeedSQL());
  }
  let closed = false;
  const wrap = (query, parameters = []) => {
    const invoke = (kind) => {
      const statement = sqlite.prepare(query);
      const started = performance.now();
      if (kind === 'first') return statement.get(...parameters) ?? null;
      if (kind === 'all') return { success: true, results: statement.all(...parameters), meta: { duration: performance.now() - started } };
      const result = statement.run(...parameters);
      return { success: true, results: [], meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid), duration: performance.now() - started } };
    };
    return {
      bind(...values) { return wrap(query, values); },
      async first(column) { const row = invoke('first'); return column ? row?.[column] ?? null : row; },
      async all() { return invoke('all'); },
      async run() { return invoke('run'); },
      _execute() { return invoke('run'); },
    };
  };
  return {
    prepare(query) { return wrap(query); },
    async batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map(statement => statement._execute());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
    async exec(query) { sqlite.exec(query); return { count: 1, duration: 0 }; },
    close() { if (!closed) { sqlite.close(); closed = true; } },
  };
}

export const createLocalDB = openLocalDatabase;
