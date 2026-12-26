// ============================================================
// Migration 6's Realtime policies, run against a STAND-IN for Supabase.
// Docker/Supabase CLI isn't available, so this builds a scratch local database
// with minimal copies of the pieces the policies touch:
//   - roles anon / authenticated
//   - auth.uid()            (reads request.jwt.claim.sub, like Supabase's)
//   - realtime.messages     (topic, extension; RLS on) and realtime.topic()
//     (reads the realtime.topic setting, like Supabase's)
// then applies ALL migrations with `prisma migrate deploy` and checks who can
// read / write channel messages for each role.
// What this proves: the function and policy logic, grants, search_path.
// What it cannot prove: the real Realtime server's behaviour (how it sets the
// role/claims/topic, caching, the REST broadcast endpoint). See the README.
// ============================================================

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { PrismaClient } from '@prisma/client'
import { resolveTestDatabaseUrl } from './safety'

const base = new URL(resolveTestDatabaseUrl())
const DB = 'oddo_rtpolicy_test'
const adminUrl = (db: string) => `${base.protocol}//${base.username}@${base.hostname}:${base.port}/${db}`
const scratchUrl = adminUrl(DB)

let admin: PrismaClient
let db: PrismaClient

const ids = {
  owner: '11111111-1111-4111-8111-111111111111',
  editor: '22222222-2222-4222-8222-222222222222',
  viewer: '33333333-3333-4333-8333-333333333333',
  pending: '44444444-4444-4444-8444-444444444444',
  removed: '55555555-5555-4555-8555-555555555555',
  outsider: '66666666-6666-4666-8666-666666666666',
  otherOwner: '77777777-7777-4777-8777-777777777777',
}
const TRIP = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const OTHER_TRIP = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

beforeAll(async () => {
  admin = new PrismaClient({ datasources: { db: { url: adminUrl('postgres') } } })
  await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`)
  await admin.$executeRawUnsafe(`CREATE DATABASE ${DB}`)

  db = new PrismaClient({ datasources: { db: { url: scratchUrl } } })
  await db.$executeRawUnsafe(`DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  END $$`)
  for (const sql of [
    `CREATE SCHEMA auth`,
    `CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$`,
    `GRANT USAGE ON SCHEMA auth TO anon, authenticated`,
    `GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated`,
    `CREATE SCHEMA realtime`,
    `CREATE TABLE realtime.messages (id bigserial PRIMARY KEY, topic text NOT NULL, extension text NOT NULL, payload jsonb)`,
    `ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY`,
    `CREATE FUNCTION realtime.topic() RETURNS text LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('realtime.topic', true), '') $$`,
    `GRANT USAGE ON SCHEMA realtime TO anon, authenticated`,
    `GRANT EXECUTE ON FUNCTION realtime.topic() TO anon, authenticated`,
    `GRANT SELECT, INSERT ON realtime.messages TO authenticated`,
    `GRANT USAGE, SELECT ON SEQUENCE realtime.messages_id_seq TO authenticated`,
    // Storage stand-in, for the trip-photos policies (migrations 2 and 7)
    `CREATE SCHEMA storage`,
    `CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[])`,
    `CREATE TABLE storage.objects (id bigserial PRIMARY KEY, bucket_id text, name text)`,
    `ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY`,
    `CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$ SELECT (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$`,
    `GRANT USAGE ON SCHEMA storage TO anon, authenticated`,
    `GRANT SELECT, INSERT, DELETE ON storage.objects TO anon, authenticated`,
    `GRANT USAGE, SELECT ON SEQUENCE storage.objects_id_seq TO anon, authenticated`,
    // Supabase grants new public tables to these roles by default; migrations must take that back
    `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated`,
  ]) await db.$executeRawUnsafe(sql)

  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['prisma', 'migrate', 'deploy'], {
    stdio: 'pipe', shell: process.platform === 'win32',
    env: { ...process.env, DATABASE_URL: scratchUrl, DIRECT_URL: scratchUrl },
  })

  const user = (id: string, n: string) => db.user.create({ data: { id, email: `${n}@example.test` } })
  for (const [n, id] of Object.entries(ids)) await user(id, n)
  await db.trip.create({ data: { id: TRIP, userId: ids.owner, title: 'T', startDate: new Date('2027-06-01'), endDate: new Date('2027-06-02') } })
  await db.trip.create({ data: { id: OTHER_TRIP, userId: ids.otherOwner, title: 'O', startDate: new Date('2027-06-01'), endDate: new Date('2027-06-02') } })
  const m = (who: keyof typeof ids, role: string, status: string) =>
    db.tripMember.create({ data: { tripId: TRIP, email: `${who}@example.test`, role, status, userId: ids[who] } })
  await m('editor', 'EDITOR', 'ACCEPTED')
  await m('viewer', 'VIEWER', 'ACCEPTED')
  await m('pending', 'EDITOR', 'PENDING')
  await m('removed', 'EDITOR', 'REMOVED')
  // one message per extension on each trip's channel, as the Realtime server would have staged
  for (const topic of [`trip:${TRIP}`, `trip:${OTHER_TRIP}`])
    for (const extension of ['broadcast', 'presence', 'postgres_changes'])
      await db.$executeRaw`INSERT INTO realtime.messages (topic, extension) VALUES (${topic}, ${extension})`
}, 300_000)

afterAll(async () => {
  await db?.$disconnect()
  await admin?.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`).catch(() => {})
  await admin?.$disconnect()
})

type Ctx = { role?: 'authenticated' | 'anon'; sub?: string | null; topic?: string | null }

/** Run `fn` the way Realtime does: as the caller's role, with their claims and the channel topic, in a transaction that is rolled back. */
async function asUser<T>(ctx: Ctx, fn: (tx: PrismaClient) => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; code: string }> {
  class Rollback extends Error {}
  let result: { ok: true; value: T } | { ok: false; code: string } = { ok: false, code: 'unset' }
  try {
    await db.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL ROLE ${ctx.role ?? 'authenticated'}`)
      await tx.$queryRaw`SELECT set_config('request.jwt.claim.sub', ${ctx.sub ?? ''}, true), set_config('realtime.topic', ${ctx.topic ?? ''}, true)`
      try {
        result = { ok: true, value: await fn(tx as unknown as PrismaClient) }
      } catch (e) {
        result = { ok: false, code: String((e as { meta?: { code?: string } }).meta?.code ?? (e as Error).message) }
      }
      throw new Rollback()
    })
  } catch (e) {
    if (!(e instanceof Rollback)) throw e
  }
  return result
}

const readable = async (ctx: Ctx) => {
  // Realtime stages a row for the topic being joined and asks whether it is visible; the policy
  // decides from realtime.topic(), the user and the extension, so we look at the joined topic's rows.
  const r = await asUser(ctx, (tx) => tx.$queryRaw<Array<{ extension: string; topic: string }>>`SELECT extension, topic FROM realtime.messages WHERE topic = ${ctx.topic ?? ''} ORDER BY id`)
  return r.ok ? r.value.map((x) => `${x.extension}@${x.topic === `trip:${TRIP}` ? 'T' : 'O'}`) : `error:${r.code}`
}
const topicT = `trip:${TRIP}`

describe('who can LISTEN (select policy)', () => {
  it.each(['owner', 'editor', 'viewer'] as const)('%s sees broadcast and presence on their trip channel, never postgres_changes', async (who) => {
    expect(await readable({ sub: ids[who], topic: topicT })).toEqual(['broadcast@T', 'presence@T'])
  })

  it.each(['pending', 'removed', 'outsider'] as const)('%s sees nothing', async (who) => {
    expect(await readable({ sub: ids[who], topic: topicT })).toEqual([])
  })

  it('a member of one trip cannot listen on another trip\'s channel', async () => {
    expect(await readable({ sub: ids.otherOwner, topic: topicT })).toEqual([])
    expect(await readable({ sub: ids.owner, topic: `trip:${OTHER_TRIP}` })).toEqual([])
  })

  it('a signed-in user with no claims, and anon, see nothing', async () => {
    expect(await readable({ sub: null, topic: topicT })).toEqual([])
    expect(String(await readable({ role: 'anon', sub: null, topic: topicT }))).toMatch(/^error:|^\[\]$/) // anon has no grants at all
  })

  it.each([
    ['no topic', null],
    ['not a trip topic', 'room-1'],
    ['prefix only', 'trip:'],
    ['wildcard', 'trip:%'],
    ['underscore wildcard', `trip:${TRIP.replace(/a/g, '_')}`],
    ['id with a suffix', `${topicT}x`],
    ['upper-cased id', `trip:${TRIP.toUpperCase()}`],
    ['sql-ish', `trip:${TRIP}' OR '1'='1`],
  ])('odd topic (%s) matches nothing', async (_n, topic) => {
    expect(await readable({ sub: ids.owner, topic })).toEqual([])
  })

  it('membership is evaluated live: removing someone denies the next join, accepting grants it', async () => {
    expect(await readable({ sub: ids.editor, topic: topicT })).toHaveLength(2)
    await db.tripMember.updateMany({ where: { userId: ids.editor }, data: { status: 'REMOVED' } })
    expect(await readable({ sub: ids.editor, topic: topicT })).toEqual([])
    await db.tripMember.updateMany({ where: { userId: ids.editor }, data: { status: 'ACCEPTED' } })
    expect(await readable({ sub: ids.editor, topic: topicT })).toHaveLength(2)
  })
})

describe('who can SEND (insert policy)', () => {
  const insert = (ext: string, ctx: Ctx) =>
    asUser(ctx, (tx) => tx.$executeRaw`INSERT INTO realtime.messages (topic, extension) VALUES (${ctx.topic ?? ''}, ${ext})`)

  it.each(['owner', 'editor', 'viewer'] as const)('%s may announce presence on their channel', async (who) => {
    expect((await insert('presence', { sub: ids[who], topic: topicT })).ok).toBe(true)
  })

  it.each(['owner', 'editor', 'viewer'] as const)('%s may NOT send a broadcast (only the server can)', async (who) => {
    const r = await insert('broadcast', { sub: ids[who], topic: topicT })
    expect(r.ok).toBe(false)
  })

  it.each(['owner', 'editor', 'viewer'] as const)('%s may not write postgres_changes either', async (who) => {
    expect((await insert('postgres_changes', { sub: ids[who], topic: topicT })).ok).toBe(false)
  })

  it.each(['pending', 'removed', 'outsider'] as const)('%s may not announce presence', async (who) => {
    expect((await insert('presence', { sub: ids[who], topic: topicT })).ok).toBe(false)
  })

  it('nobody can announce presence on another trip\'s channel', async () => {
    expect((await insert('presence', { sub: ids.owner, topic: `trip:${OTHER_TRIP}` })).ok).toBe(false)
  })
})

describe('the function itself', () => {
  it('is SECURITY DEFINER with an empty search_path, in a private schema', async () => {
    const [row] = await db.$queryRaw<Array<{ secdef: boolean; config: string[] | null; schema: string }>>`
      SELECT p.prosecdef AS secdef, p.proconfig AS config, n.nspname AS schema
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE p.proname = 'can_join_trip_channel'`
    expect(row.schema).toBe('private')
    expect(row.secdef).toBe(true)
    expect(row.config).toEqual(['search_path=""'])
  })

  it('only authenticated may execute it (not anon, not PUBLIC) and only authenticated may use the schema', async () => {
    const [row] = await db.$queryRaw<Array<Record<string, boolean>>>`
      SELECT has_function_privilege('authenticated', 'private.can_join_trip_channel(text)', 'EXECUTE') AS auth_exec,
             has_function_privilege('anon',          'private.can_join_trip_channel(text)', 'EXECUTE') AS anon_exec,
             has_schema_privilege('authenticated', 'private', 'USAGE') AS auth_usage,
             has_schema_privilege('anon',          'private', 'USAGE') AS anon_usage`
    expect(row).toEqual({ auth_exec: true, anon_exec: false, auth_usage: true, anon_usage: false })
    const [pub] = await db.$queryRaw<Array<{ acl: string | null }>>`SELECT proacl::text AS acl FROM pg_proc WHERE proname = 'can_join_trip_channel'`
    expect(pub.acl).not.toMatch(/(^\{|,)=X/) // no PUBLIC grant ("=X/owner")
  })

  it('anon calling it directly is refused', async () => {
    const r = await asUser({ role: 'anon', sub: null }, (tx) => tx.$queryRawUnsafe(`SELECT private.can_join_trip_channel('trip:x')`))
    expect(r.ok).toBe(false)
  })

  it('authenticated users still cannot read the app tables directly (the function is the only door)', async () => {
    const r = await asUser({ sub: ids.owner }, (tx) => tx.$queryRawUnsafe(`SELECT count(*) FROM public.trips`))
    expect(r.ok).toBe(false)
  })

  it('exactly two policies exist, both for authenticated only, and none allows broadcast inserts', async () => {
    const rows = await db.$queryRaw<Array<{ policyname: string; cmd: string; roles: string; with_check: string | null }>>`
      SELECT policyname, cmd, roles::text AS roles, with_check FROM pg_policies WHERE schemaname = 'realtime' AND tablename = 'messages' ORDER BY cmd`
    expect(rows.map((r) => [r.policyname, r.cmd, r.roles])).toEqual([
      ['trip members can track presence', 'INSERT', '{authenticated}'],
      ['trip members can listen', 'SELECT', '{authenticated}'],
    ])
    expect(rows.find((r) => r.cmd === 'INSERT')!.with_check).toMatch(/'presence'/)
    expect(rows.find((r) => r.cmd === 'INSERT')!.with_check).not.toMatch(/broadcast/)
  })
})

describe('suspended users (migration 7)', () => {
  const suspend = (id: string, on: boolean) => db.user.update({ where: { id }, data: { suspendedAt: on ? new Date() : null } })
  const mine = `${ids.owner}/general/a.jpg`
  const theirs = `${ids.otherOwner}/general/b.jpg`
  const storage = (sub: string | null, role: 'authenticated' | 'anon' = 'authenticated') => ({
    read: async () => {
      const r = await asUser({ sub, role }, (tx) => tx.$queryRaw<Array<{ name: string }>>`SELECT name FROM storage.objects ORDER BY name`)
      return r.ok ? r.value.map((x) => x.name) : `error:${r.code}`
    },
    upload: (name: string) => asUser({ sub, role }, (tx) => tx.$executeRaw`INSERT INTO storage.objects (bucket_id, name) VALUES ('trip-photos', ${name})`),
    remove: (name: string) => asUser({ sub, role }, (tx) => tx.$executeRaw`DELETE FROM storage.objects WHERE name = ${name}`),
  })

  beforeAll(async () => {
    await db.$executeRaw`INSERT INTO storage.objects (bucket_id, name) VALUES ('trip-photos', ${mine}), ('trip-photos', ${theirs}), ('other', ${mine})`
  })

  it('an active user still reads, uploads and deletes only in their own folder', async () => {
    const s = storage(ids.owner)
    expect(await s.read()).toEqual([mine])
    expect((await s.upload(`${ids.owner}/x/new.jpg`)).ok).toBe(true)
    expect((await s.upload(`${ids.otherOwner}/x/new.jpg`)).ok).toBe(false)
    expect(await s.remove(mine)).toEqual({ ok: true, value: 1 })
    expect(await s.remove(theirs)).toEqual({ ok: true, value: 0 })
    expect(await storage(null, 'anon').read()).toEqual([])
  })

  it('suspending blocks files, listening and presence at once; restoring brings them back', async () => {
    await suspend(ids.owner, true)
    const s = storage(ids.owner)
    expect(await s.read()).toEqual([])
    expect((await s.upload(`${ids.owner}/x/new.jpg`)).ok).toBe(false)
    expect(await s.remove(mine)).toEqual({ ok: true, value: 0 })
    expect(await readable({ sub: ids.owner, topic: topicT })).toEqual([])
    // Someone else on the same trip is not affected
    expect(await readable({ sub: ids.editor, topic: topicT })).toHaveLength(2)

    await suspend(ids.owner, false)
    expect(await s.read()).toEqual([mine])
    expect(await readable({ sub: ids.owner, topic: topicT })).toHaveLength(2)
  })

  it('the helper is locked down like the other one', async () => {
    const [row] = await db.$queryRaw<Array<Record<string, unknown>>>`
      SELECT p.prosecdef AS secdef, p.proconfig AS config, p.proacl::text AS acl,
             has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth, has_function_privilege('anon', p.oid, 'EXECUTE') AS anon
      FROM pg_proc p WHERE p.proname = 'is_not_suspended'`
    expect(row).toMatchObject({ secdef: true, config: ['search_path=""'], auth: true, anon: false })
    expect(String(row.acl)).not.toMatch(/(^\{|,)=X/)
  })

  it('admin_audit_log: RLS on, no policies, nothing granted to anon or authenticated', async () => {
    const [t] = await db.$queryRaw<Array<{ rls: boolean; policies: number }>>`
      SELECT c.relrowsecurity AS rls, (SELECT count(*)::int FROM pg_policies p WHERE p.tablename = c.relname) AS policies
      FROM pg_class c WHERE c.oid = 'public.admin_audit_log'::regclass`
    expect(t).toEqual({ rls: true, policies: 0 })
    for (const role of ['anon', 'authenticated'])
      for (const p of ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) {
        const [g] = await db.$queryRaw<Array<{ ok: boolean }>>`SELECT has_table_privilege(${role}, 'public.admin_audit_log', ${p}) AS ok`
        expect(g.ok, `${role} ${p}`).toBe(false)
      }
  })
})
