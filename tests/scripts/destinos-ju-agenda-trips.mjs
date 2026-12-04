import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {PGlite} = await import(process.env.PGLITE_MODULE ?? "@electric-sql/pglite");
const db = new PGlite();
const path = new URL('../../', import.meta.url).pathname;
await db.exec(readFileSync(path+'tests/fixtures/destinos-ju-agenda-trips.sql','utf8'));
await db.exec(readFileSync(path+'supabase/migrations/20261204192000_destinos_ju_agenda_trips.sql','utf8'));
const id = n => '00000000-0000-0000-0000-'+String(n).padStart(12,'0');
const route = (host='www.destinoscomaju.com.br',year=2027) => db.query('select * from public.destinos_ju_agenda_trips($1,$2)',[host,year]);
const login = async n => {await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub = '${id(n)}'`);};
for (const role of [1,2,3]) {
  await login(role);
  const rows = (await route()).rows;
  assert.deepEqual(rows.map(r=>r.id),[id(1),id(2),id(3)]);
  assert.deepEqual(Object.keys(rows[0]),['id','client_name','destination','start_date','end_date']);
  assert.equal((await route('destinoscomaju.com.br')).rows.length,3);
  assert.equal((await route('other.test')).rows.length,0);
  assert.equal((await route(undefined,2026)).rows.length,0);
}
for (const role of [4,5,6]) {await login(role); assert.equal((await route()).rows.length,0);}
await db.exec(`RESET ROLE; UPDATE public.trips SET start_date='2027-05-12' WHERE id='${id(2)}'`);
for (const role of [1,2,3]) {
  await login(role);
  const rows=(await route()).rows;
  assert.equal(rows.length,3);
  assert.equal(new Date(rows.find(r=>r.id===id(2)).start_date).toISOString().slice(0,10),'2027-05-12');
}
await db.exec("RESET ROLE; SET ROLE anon");
await assert.rejects(route(),/permission denied/);
await db.exec("RESET ROLE; UPDATE public.agency_public_domains SET admin_portal_enabled=false; ");
await login(1); assert.equal((await route()).rows.length,0);
await db.close();
console.log('PASS: 3 profiles, both host aliases, cross-tenant denial, denied permissions, inactive user, year range, date update, minimal projection, anon denial, disabled portal.');
