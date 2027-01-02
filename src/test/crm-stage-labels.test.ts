import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

const rename = readFileSync('docs/operations/crm-unused-stage-labels.sql', 'utf8');
const seed = readFileSync('drizzle/migrations/0102_crm_new_account_stage_labels.sql', 'utf8');
const db = new PGlite();
const owner = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

beforeAll(async () => {
  await db.exec(`CREATE TABLE pipeline_stages (
    id uuid DEFAULT gen_random_uuid(), user_id uuid, name text,
    position integer, color text, legacy_key text, is_default boolean
  );
  CREATE TABLE opportunities (user_id uuid, stage text);
  CREATE TABLE operations (user_id uuid, opportunity_id uuid);
  CREATE TABLE quotes (user_id uuid, opportunity_id uuid);`);
  await db.exec(seed);
});
afterAll(async () => { await db.close(); });

async function legacy(n: number) {
  await db.query(`INSERT INTO pipeline_stages (user_id,name,position,legacy_key,is_default) VALUES
    ($1,'Negociação / Ajustes',4,'negotiation',true),
    ($1,'Follow-up',5,'follow_up',true),
    ($1,'Perdido / Arquivado',7,'lost',true)`, [owner(n)]);
}
async function names(n: number) {
  return (await db.query<{ name: string }>(
    'SELECT name FROM pipeline_stages WHERE user_id=$1 AND is_default ORDER BY position', [owner(n)]
  )).rows.map(row => row.name);
}
const oldNames = ['Negociação / Ajustes', 'Follow-up', 'Perdido / Arquivado'];

describe('Etapas somente em contas novas ou sem uso do CRM', () => {
  it('creates the new sequence for new accounts and never recreates existing stages', async () => {
    await db.query('SELECT seed_default_pipeline_stages($1)', [owner(1)]);
    expect(await names(1)).toEqual(['Nova oportunidade','Em Atendimento','Orçamento em Criação',
      'Orçamento Enviado','Ajustes','Negociação','Fechado','Perdido']);
    await db.query('SELECT seed_default_pipeline_stages($1)', [owner(1)]);
    expect(await names(1)).toHaveLength(8);
  });
  it('renames unused default stages, preserving IDs, positions and keys, idempotently', async () => {
    await legacy(2);
    const before = (await db.query('SELECT id,position,legacy_key FROM pipeline_stages WHERE user_id=$1 ORDER BY position', [owner(2)])).rows;
    await db.exec(rename);
    expect(await names(2)).toEqual(['Ajustes','Negociação','Perdido']);
    expect((await db.query('SELECT id,position,legacy_key FROM pipeline_stages WHERE user_id=$1 ORDER BY position', [owner(2)])).rows).toEqual(before);
    expect((await db.query(rename)).rows).toHaveLength(0);
  });
  it.each(['new_contact','closed','lost'])('preserves accounts containing an opportunity in %s, including archives', async stage => {
    const n = {new_contact:3,closed:4,lost:5}[stage]!;
    await legacy(n);
    await db.query('INSERT INTO opportunities VALUES ($1,$2)', [owner(n),stage]);
    await db.exec(rename);
    expect(await names(n)).toEqual(oldNames);
  });
  it.each(['operations','quotes'])('preserves surviving CRM links in %s even without current cards', async table => {
    const n = table === 'operations' ? 6 : 7;
    await legacy(n);
    await db.query(`INSERT INTO ${table} VALUES ($1,$2)`, [owner(n),owner(99)]);
    await db.exec(rename);
    expect(await names(n)).toEqual(oldNames);
  });
  it('preserves a custom funnel even when it is empty', async () => {
    await legacy(8);
    await db.query("INSERT INTO pipeline_stages (user_id,name,legacy_key,is_default) VALUES ($1,'Meu atendimento','custom_1',false)", [owner(8)]);
    await db.exec(rename);
    expect(await names(8)).toEqual(oldNames);
  });
  it('never overwrites a renamed stage or renames a different agency with CRM records', async () => {
    await legacy(9);
    await db.query("UPDATE pipeline_stages SET name='Aguardar cliente' WHERE user_id=$1 AND legacy_key='follow_up'", [owner(9)]);
    await db.exec(rename);
    expect(await names(9)).toEqual(['Ajustes','Aguardar cliente','Perdido']);
    expect(await names(3)).toEqual(oldNames);
  });
});