import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sql } from './helpers.ts';

describe('schema', () => {
  it('all public tables have RLS', () => {
    const tables = sql<{ tablename: string; rowsecurity: boolean }>(
      "select tablename, rowsecurity from pg_tables where schemaname = 'public'",
    );
    assert.ok(tables.length >= 17);
    assert.deepEqual(tables.filter((t) => !t.rowsecurity), []);
  });
});
