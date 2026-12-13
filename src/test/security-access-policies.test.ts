// Live, read-only regression checks against deployed PostgreSQL policy predicates.
// No rows/files are inserted, updated or removed; identities are evaluated, not signed in.
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

function query(sql: string): Record<string, any>[] {
  const result = JSON.parse(execFileSync('lovable', ['supabase', 'query', sql, '--json'], { encoding: 'utf8' }));
  return result.rows;
}
const policies = query(`SELECT schemaname,tablename,policyname,qual,with_check FROM pg_policies WHERE schemaname IN ('public','storage')`);
function policy(name: string) {
  const p = policies.find(p => p.policyname === name);
  if (!p) throw new Error(`Missing policy: ${name}`);
  return p;
}
const members = query(`SELECT DISTINCT ON (agency_id) agency_id,auth_user_id FROM agency_team_members WHERE status='active' AND auth_user_id IS NOT NULL AND NOT public.has_role(auth_user_id,'admin') ORDER BY agency_id LIMIT 2`);
const caller = members[0];
const foreign = members[1];
if (!caller || !foreign) throw new Error('Two non-admin agencies are required for isolation regression checks');
// The read-only gateway role cannot execute this restricted helper. Evaluate its
// deployed SQL body in-place (without widening its EXECUTE grants).
const helper = query(`SELECT pg_get_functiondef('public.same_agency_as(uuid)'::regprocedure) AS definition`)[0]?.definition as string;
const helperBody = helper.split('$function$')[1]?.trim().replace(/^SELECT\s+/i, '').replace(/;$/, '');
if (!helperBody) throw new Error('Missing deployed agency helper body');
const agencyDefinition = query(`SELECT pg_get_functiondef('public.user_agency_id(uuid)'::regprocedure) AS definition`)[0]?.definition as string;
const agencyBody = agencyDefinition.split('$function$')[1]?.trim().replace(/^SELECT\s+/i, '').replace(/;$/, '');
if (!agencyBody) throw new Error('Missing deployed agency resolution body');
function evaluate(expression: string, rows: string) {
  expression = expression.replace(/same_agency_as\(owner\)/g, `(${helperBody.split('_owner').join('owner')})`);
  expression = expression.split('public.user_agency_id(owner)').join(`(${agencyBody.split('_uid').join('objects.owner')})`)
    .split('public.user_agency_id(auth.uid())').join(`(${agencyBody.split('_uid').join('auth.uid()')})`);
  const results = query(`WITH claims AS MATERIALIZED (SELECT set_config('request.jwt.claim.sub','${caller.auth_user_id}',true)) SELECT COALESCE((${expression}),false) AS allowed FROM claims CROSS JOIN (${rows}) objects`);
  return results[0]?.allowed;
}
function object(owner: string, bucket = 'media-files', name = 'test.jpg') {
  return `SELECT '${owner}'::uuid AS owner,'${bucket}'::text AS bucket_id,'${name}'::text AS name`;
}

describe('deployed access policy regressions (read-only)', () => {
  it('allows a colleague of the owner agency to retain media ownership', () => {
    expect(evaluate(policy('Agency updates own media objects').with_check, object(caller.agency_id))).toBe(true);
  });
  it('rejects reassignment of media to another agency', () => {
    expect(evaluate(policy('Agency updates own media objects').with_check, object(foreign.agency_id))).toBe(false);
  });
  it('rejects modification of another agency media', () => {
    expect(evaluate(policy('Agency updates own media objects').qual, object(foreign.agency_id))).toBe(false);
  });
  it('allows deletion of own supplier logo', () => {
    expect(evaluate(policy('Authenticated users can delete supplier logos').qual, object(caller.auth_user_id, 'supplier-logos'))).toBe(true);
  });
  it('rejects deletion of another supplier logo', () => {
    expect(evaluate(policy('Authenticated users can delete supplier logos').qual, object(foreign.auth_user_id, 'supplier-logos'))).toBe(false);
  });
  it('rejects changing the owner of supplier logos', () => {
    expect(evaluate(policy('Authenticated users can update supplier logos').with_check, object(foreign.auth_user_id, 'supplier-logos'))).toBe(false);
  });
  it('allows uploading certificates only in the callers certificate folder', () => {
    expect(evaluate(policy('Authenticated users can upload academy files').with_check, object(caller.auth_user_id, 'academy-files', `certificates/${caller.auth_user_id}/test.pdf`))).toBe(true);
  });
  it('rejects overwriting Academy editorial content by non-admin users', () => {
    expect(evaluate(policy('Authenticated users can upload academy files').with_check, object(caller.auth_user_id, 'academy-files', 'certificate-templates/test.png'))).toBe(false);
  });
  it('rejects deletion of another users Academy certificate', () => {
    expect(evaluate(policy('Authenticated users can delete academy files').qual, object(foreign.auth_user_id, 'academy-files', `certificates/${foreign.auth_user_id}/test.pdf`))).toBe(false);
  });
  it('does not allow anonymous temp gallery deletion', () => {
    expect(policies.filter(p => p.policyname === 'Anon delete temp tour guide files')).toHaveLength(0);
  });
  for (const name of ['Anyone can view achievements for ranking','Authenticated view progress for ranking','Authenticated view certificates for ranking','Authenticated view attendees','Anyone authenticated can view confirmations']) {
    it(`${name}: rejects other users raw rows`, () => {
      expect(evaluate(policy(name).qual, `SELECT '${foreign.auth_user_id}'::uuid AS user_id`)).toBe(false);
    });
    it(`${name}: preserves own rows`, () => {
      expect(evaluate(policy(name).qual, `SELECT '${caller.auth_user_id}'::uuid AS user_id`)).toBe(true);
    });
  }
  it('keeps intended public images public and quote documents private', () => {
    const buckets = query(`SELECT id,public FROM storage.buckets WHERE id IN ('media-files','supplier-logos','academy-files','tour-guides-gallery','quote-documents')`);
    expect(buckets.filter(b => b.id !== 'quote-documents').every(b => b.public)).toBe(true);
    expect(buckets.find(b => b.id === 'quote-documents')?.public).toBe(false);
  });
  it('keeps active cruise taxonomy available to users', () => {
    expect(evaluate(policy('Leitura pública perfis').qual, 'SELECT true AS ativo')).toBe(true);
  });
  it('requires a published quote and explicitly public document for shared reads', () => {
    const p = policy('Public can read shared quote documents');
    // Evaluate the actual stored expression with synthetic parent rows, not client data.
    const definition = query(`SELECT pg_get_functiondef('public.public_quote_document_file_allowed(text)'::regprocedure) AS definition`)[0]?.definition as string;
    const body = definition.split('$function$')[1]?.trim().replace(/;$/, '');
    if (!body) throw new Error('Missing public document gate');
    const gate = body.replace(/public.quote_documents/g, 'test_documents').replace(/public.quotes/g, 'test_quotes').replace(/p_file_path/g, 'objects.name');
    const expression = p.qual.replace(/(?:public\.)?public_quote_document_file_allowed\(name\)/g, `(${gate})`);
    for (const [isPublic, status, allowed] of [[true,'published',true],[false,'published',false],[true,'draft',false],[true,'cancelled',false]] as const) {
      const rows = query(`WITH test_documents AS (SELECT 'file.pdf'::text file_path, ${isPublic} is_public, 1 quote_id), test_quotes AS (SELECT 1 id,'${status}'::text status) SELECT ${expression} AS allowed FROM (SELECT 'quote-documents'::text bucket_id,'file.pdf'::text name) objects`);
      expect(rows[0]?.allowed).toBe(allowed);
    }
  });
  it('does not grant anonymous reads on private quote tables', () => {
    const rows = query(`SELECT has_table_privilege('anon','public.quotes','SELECT') AS quotes,has_table_privilege('anon','public.quote_documents','SELECT') AS documents`);
    expect(rows[0]).toEqual({quotes: false, documents: false});
  });
  it('rejects an unmatched file even if a different document is public', () => {
    const definition = query(`SELECT pg_get_functiondef('public.public_quote_document_file_allowed(text)'::regprocedure) AS definition`)[0]?.definition as string;
    const body = definition.split('$function$')[1]?.trim().replace(/;$/, '');
    if (!body) throw new Error('Missing public document gate');
    const expression = body.replace(/public.quote_documents/g, 'test_documents').replace(/public.quotes/g, 'test_quotes').replace(/p_file_path/g, "'foreign/file.pdf'");
    const rows = query(`WITH test_documents AS (SELECT 'own/file.pdf'::text file_path, true is_public, 1 quote_id), test_quotes AS (SELECT 1 id,'published'::text status) ${expression} AS allowed`);
    expect(rows[0]?.allowed).toBe(false);
  });
  it('returns the same aggregate for an ordinary user and admin without private certificate fields', () => {
    const definition = query(`SELECT pg_get_functiondef('public.academy_ranking_summary()'::regprocedure) AS definition`)[0]?.definition as string;
    const body = definition.split('$function$')[1]?.trim().replace(/;$/, '');
    if (!body) throw new Error('Missing ranking body');
    // Gateway cannot execute the restricted helper/view; use base profiles for
    // the projection only. Auth predicate uses concrete non-admin/admin IDs.
    const admin = query(`SELECT user_id FROM user_roles WHERE role='admin' LIMIT 1`)[0];
    if (!admin) throw new Error('Admin required');
    const evaluateRanking = (id: string) => query(`SELECT count(*) n, sum(trails_completed) trails FROM (${body.replace(/auth.uid\(\)/g, `'${id}'::uuid`).replace(/public.profiles_public/g, 'public.profiles')}) r(user_id,name,avatar_url,agency_name,trails_completed,total_score,avg_exam_score)`)[0];
    const ordinary = evaluateRanking(caller.auth_user_id);
    expect(Number(ordinary.n)).toBeGreaterThan(0);
    expect(ordinary).toEqual(evaluateRanking(admin.user_id));
    const expected = query(`SELECT count(DISTINCT user_id) n FROM (SELECT user_id FROM user_certificates UNION SELECT user_id FROM user_exam_attempts WHERE passed) x`)[0];
    expect(ordinary.n).toBe(expected.n);
  });
  it('exposes aggregate ranking to authenticated callers but not anonymously', () => {
    const rows = query(`SELECT has_function_privilege('anon','public.academy_ranking_summary()','EXECUTE') AS anonymous,has_function_privilege('authenticated','public.academy_ranking_summary()','EXECUTE') AS authenticated`);
    expect(rows[0]).toEqual({ anonymous: false, authenticated: true });
  });
});
// Shared content and no-login submissions (46 scanner findings, Dec 2026).
const sharedTables = ['quiz_options','quiz_questions','mentorship_modules','trail_linked_materials','mentorship_lessons','trail_exam_questions','mentorship_materials','mentorship_videos','trail_materials','mentorship_meetings','trail_exam_options','feedback_settings','client_subcategories','promoter_settings','vitrine_categories','qa_answer_likes','flight_cache','operator_reviews','survey_questions','help_center_chunks','platform_settings','companhias_maritimas_perfis','benefit_comments','supplier_reviews','air_blocks','team_permission_catalog','showcase_stats','news_curation','qa_questions','business_card_stats','supplier_likes','community_monthly_awards','academy_settings','place_cache','companhias_maritimas','news_likes','cruise_reviews','community_highlights','survey_responses','advisor_reviews','qa_answer_votes','gamification_points','qa_answers','trail_speakers'];
function body(signature: string) {
  const definition = query(`SELECT pg_get_functiondef('${signature}'::regprocedure) AS definition`)[0]?.definition as string;
  const sql = definition?.split('$function$')[1]?.trim().replace(/^SELECT\s+/i, '').replace(/;$/, '');
  if (!sql) throw new Error(`Missing function body: ${signature}`);
  return sql;
}
function asUser(userId: string, expression: string) {
  return query(`WITH claims AS MATERIALIZED (SELECT set_config('request.jwt.claim.sub','${userId}',true)) SELECT COALESCE((${expression}),false) AS allowed FROM claims`)[0]?.allowed;
}

describe('shared content is limited to valid accounts (read-only)', () => {
  it('leaves no rule that accepts any account or any visitor on the reviewed tables', () => {
    const open = query(`SELECT tablename,policyname FROM pg_policies WHERE schemaname='public' AND tablename IN (${sharedTables.map(t => `'${t}'`).join(',')}) AND roles::text !~ 'service_role' AND (qual IN ('true','(auth.role() = ''authenticated''::text)') OR with_check = 'true')`);
    expect(open).toEqual([]);
  });
  it('keeps server-only data closed to direct reads', () => {
    const direct = query(`SELECT tablename FROM pg_policies WHERE schemaname='public' AND tablename IN ('flight_cache','place_cache','help_center_chunks','team_permission_catalog') AND roles::text !~ 'service_role'`);
    expect(direct).toEqual([]);
  });
  const access = body('public.has_platform_access()').split('public.trial_access_blocked()').join(`(${body('public.trial_access_blocked()')})`);
  it('lets an active account read shared content', () => {
    const active = query(`SELECT user_id FROM public.subscriptions s WHERE is_active AND NOT is_trial AND NOT trial_expired AND NOT public.has_role(user_id,'admin') AND NOT EXISTS (SELECT 1 FROM public.agency_team_members m WHERE m.auth_user_id = s.user_id) LIMIT 1`)[0];
    expect(asUser(active.user_id, access)).toBe(true);
  });
  it('blocks a deactivated account', () => {
    const inactive = query(`SELECT user_id FROM public.subscriptions WHERE NOT is_active AND NOT public.has_role(user_id,'admin') LIMIT 1`)[0];
    expect(asUser(inactive.user_id, access)).toBe(false);
  });
  it('blocks callers without an account', () => {
    expect(query(`SELECT COALESCE((${access}),false) AS allowed`)[0]?.allowed).toBe(false);
  });
  it('counts visits only for showcases and cards that exist and are active', () => {
    const showcase = body('public.showcase_accepts_stats(uuid)');
    const card = body('public.business_card_accepts_stats(uuid)');
    const rows = query(`SELECT
      (SELECT ${showcase.split('_showcase_id').join('x.id')} FROM (SELECT id FROM public.agency_showcases WHERE is_active LIMIT 1) x) AS showcase_ok,
      (SELECT ${showcase.split('_showcase_id').join('x.id')} FROM (SELECT gen_random_uuid() AS id) x) AS showcase_missing,
      (SELECT ${card.split('_card_id').join('x.id')} FROM (SELECT id FROM public.business_cards WHERE is_active LIMIT 1) x) AS card_ok,
      (SELECT ${card.split('_card_id').join('x.id')} FROM (SELECT gen_random_uuid() AS id) x) AS card_missing`)[0];
    expect(rows).toEqual({ showcase_ok: true, showcase_missing: false, card_ok: true, card_missing: false });
    expect(policy('Visits recorded for existing showcases').with_check).toContain('page_view');
    expect(policy('Visits recorded for existing cards').with_check).toContain('vcard_download');
  });
  it('accepts no-login uploads only as images in the forms own folders', () => {
    const cards = policy('Allow anonymous uploads for public cards').with_check;
    const guides = policy('Anon upload temp tour guide files').with_check;
    const check = (expression: string, bucket: string, name: string) =>
      query(`SELECT COALESCE((${expression}),false) AS allowed FROM (SELECT '${bucket}'::text AS bucket_id,'${name}'::text AS name) objects`)[0]?.allowed;
    expect(check(cards, 'avatars', 'public-cards/logo_1765661234567.PNG')).toBe(true);
    expect(check(cards, 'avatars', 'public-cards/page.html')).toBe(false);
    expect(check(cards, 'avatars', 'someone/logo_1765661234567.png')).toBe(false);
    const id = '3f2a1b4c-1111-2222-3333-444455556666';
    expect(check(guides, 'tour-guides-gallery', `temp/${id}/avatar-${id}.jpg`)).toBe(true);
    expect(check(guides, 'tour-guides-gallery', `temp/${id}/${id}.svg`)).toBe(false);
    expect(check(guides, 'tour-guides-gallery', `${id}/${id}.jpg`)).toBe(false);
  });
});
