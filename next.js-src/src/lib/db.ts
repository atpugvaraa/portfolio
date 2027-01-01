import { readFile } from 'node:fs/promises';

type Row = Record<string, any>;
type Query = (text: string, values?: any[]) => Promise<Row[]>;

async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import('postgres');
    // One connection per server instance, and no prepared statements, so poolers are happy.
    const sql = postgres(url, { max: 1, prepare: false, idle_timeout: 20 });
    return (text, values = []) => sql.unsafe(text, values) as unknown as Promise<Row[]>;
  }
  if (process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is not set');
  // On your own machine with no database set up, run a real Postgres inside Node.
  const { PGlite } = await import('@electric-sql/pglite');
  const local = await PGlite.create('.data');
  await local.exec(await readFile('db/schema.sql', 'utf8'));
  // Placeholders only ever exist here, never in the real database.
  if (!(await local.query('select 1 from portfolio.thoughts limit 1')).rows.length) await local.exec(await readFile('db/placeholders.sql', 'utf8'));
  return async (text, values = []) => (await local.query<Row>(text, values)).rows;
}

const shared = globalThis as unknown as { db?: Promise<Query> };
export const query: Query = async (text, values) => {
  shared.db ??= connect();
  try { return await (await shared.db)(text, values); }
  catch (error) { if (!(await shared.db.catch(() => null))) shared.db = undefined; throw error; }
};
