// The room server for tests: the real migration in an in-process Postgres, called the way Supabase calls it.
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const MIGRATION = new URL('../../supabase/migrations/20261223130620_rooms.sql', import.meta.url);

export async function startRoomServer() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema realtime;
    create function realtime.send(payload jsonb, event text, topic text, private boolean) returns void language sql
      as $$ select pg_notify('sent', json_build_object('payload', payload, 'event', event, 'topic', topic)::text) $$;`);
  await db.exec(await readFile(MIGRATION, 'utf8'));
  const listeners = new Set();
  await db.listen('sent', (text) => { for (const listener of listeners) listener(JSON.parse(text)); });
  const rpc = (name, args = {}) => db.transaction(async (tx) => {
    if (!/^\w+$/.test(name)) throw new Error('bad name');
    await tx.exec('set local role anon');
    const keys = Object.keys(args);
    const { rows } = await tx.query(`select public.${name}(${keys.map((key, i) => `${key} => $${i + 1}`).join(', ')}) as value`, Object.values(args));
    return rows[0].value;
  });
  return { db, rpc, onSent: (listener) => { listeners.add(listener); return () => listeners.delete(listener); }, close: () => db.close() };
}
