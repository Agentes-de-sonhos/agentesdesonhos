// Run with an installed @electric-sql/pglite, or set PGLITE_MODULE.
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002';
await db.exec(`
CREATE SCHEMA private; CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE TYPE public.app_role AS ENUM ('admin','promotor','user');
CREATE TABLE public.user_feature_access(user_id uuid, feature_key text);
CREATE TABLE public.agency_offer_settings(agency_owner_id uuid primary key, enabled boolean);
CREATE TABLE public.offers(id uuid primary key default gen_random_uuid(), agency_owner_id uuid, slug text, title text, destination text, travel_start date, travel_end date, nights int, price_mode text, price_from numeric, currency text, price_note text, payment_conditions text, included_services jsonb, expires_at timestamptz, category text, description text, base_pax int, requests_count int not null default 0);
CREATE TABLE public.clients(id uuid primary key default gen_random_uuid(), user_id uuid, name text);
CREATE TABLE public.opportunities(id uuid primary key default gen_random_uuid(), user_id uuid, client_id uuid, destination text, start_date date, end_date date, adults_count int, children_count int, estimated_value numeric not null default 0,updated_at timestamptz);
CREATE TABLE public.agency_site_requests(id uuid primary key default gen_random_uuid(), agency_user_id uuid, hostname text, service_key text, service_label text, lead_name text, lead_phone text, lead_email text, preferred_channel text, destination text, summary text, details jsonb, notes text, consent_at timestamptz, consent_version text, source_url text, utm jsonb, session_id text, idempotency_key text, offer_id uuid, offer_snapshot jsonb, client_id uuid, opportunity_id uuid,created_at timestamptz default now());
CREATE TABLE public.travel_files(id uuid primary key default gen_random_uuid(), agency_id uuid, file_number integer, origin text, status text, contractor_type text, client_id uuid, opportunity_id uuid, trip_name text, primary_destination text, destinations text[], start_date date, end_date date, adults_count int, children_count int, passengers_count int, currency text, requested_amount numeric, reconfirmed_amount numeric, final_sale_amount numeric, pricing_mode text, updated_at timestamptz, UNIQUE(agency_id,file_number));
CREATE TABLE public.travel_file_services(id uuid primary key default gen_random_uuid(), file_id uuid, agency_id uuid, service_type text, product_name text, destination text, start_date date, end_date date, quantity int, passengers_count int, currency text, requested_amount numeric, reconfirmed_amount numeric, sold_amount numeric, is_required bool, status text, snapshot jsonb);
CREATE TABLE public.travel_file_events(file_id uuid, agency_id uuid, event_type text, payload jsonb);
CREATE SEQUENCE public.test_file_number;
CREATE FUNCTION public.next_agency_file_number(uuid) RETURNS integer LANGUAGE sql AS $$ SELECT nextval('public.test_file_number')::integer $$;
CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
CREATE FUNCTION private.reservations_owner_is_eligible(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT $1='${a}'::uuid $$;
CREATE FUNCTION public.offer_owner_for_host(text) RETURNS uuid LANGUAGE sql AS $$ SELECT CASE $1 WHEN 'kaributurismo.com.br' THEN '${a}'::uuid WHEN 'outra.example' THEN '${b}'::uuid END $$;
CREATE FUNCTION public.offer_is_live(public.offers) RETURNS boolean LANGUAGE sql AS $$ SELECT ($1).expires_at>now() $$;
CREATE FUNCTION public._normalize_phone(text) RETURNS text LANGUAGE sql AS $$ SELECT regexp_replace($1,'[^0-9]','','g') $$;
CREATE FUNCTION public.ensure_client_and_opportunity_for_lead(uuid,text,text,text,text) RETURNS TABLE(client_id uuid,opportunity_id uuid) LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO public.clients(user_id,name) VALUES ($1,$2) RETURNING id INTO client_id;
 INSERT INTO public.opportunities(user_id,client_id,destination,adults_count,children_count) VALUES ($1,client_id,$5,1,0) RETURNING id INTO opportunity_id;
 RETURN NEXT;
END $$;
CREATE FUNCTION public.apply_agency_request_to_opportunity(uuid,uuid) RETURNS void LANGUAGE sql AS $$
 UPDATE public.opportunities o SET start_date=(r.details->>'ctx_data_inicio')::date,end_date=(r.details->>'ctx_data_fim')::date,
 adults_count=(r.details->>'ctx_adultos')::integer,children_count=(r.details->>'ctx_criancas')::integer
 FROM public.agency_site_requests r WHERE r.id=$1 AND o.id=$2 AND o.user_id=r.agency_user_id;
$$;`);
const migration=process.env.SITE_PACKAGE_SQL ?? './drizzle/migrations/0089_site_package_reservation.sql';
await db.exec(readFileSync(migration,'utf8'));
const rows=async(s,args=[]) => (await db.query(s,args)).rows;
await db.query('INSERT INTO public.agency_offer_settings VALUES ($1,true,true),($2,true,false)',[a,b]);
async function seed(owner,slug,price,note,options={}){
 await db.query(`INSERT INTO public.offers(agency_owner_id,slug,title,destination,travel_start,nights,price_mode,price_from,currency,price_note,included_services,expires_at,category,description,base_pax)
 VALUES ($1,$2,'Foz do Iguaçu','Foz do Iguaçu','2027-02-06',4,$3,$4,$5,$6,$7::jsonb,now()+interval '5 days',$8,'Pacote Foz',$9)`,
 [owner,slug,options.mode??'fixed',price,options.currency??'BRL',note,JSON.stringify([{type:'Passagem aérea'},{type:'Hospedagem'},{type:'Alimentação'},{type:'Traslado'},{type:'Seguro viagem'}]), options.category??'Pacotes para o Carnaval',options.pax??null]);
}
const draft=(key,overrides={})=>({lead_name:'Teste fictício',lead_phone:'11999999999',adults:2,children:2,departure_city:'São Paulo',consent:true,idempotency_key:key,...overrides});
async function submit(host,slug,params){
 return (await rows('SELECT public.submit_offer_request($1,$2,$3::jsonb) AS response',[host,slug,JSON.stringify(params)]))[0].response;
}
await seed(a,'foz',2575,'Por pessoa em apartamento duplo.');
const response=await submit('kaributurismo.com.br','foz',draft('foz-a'));
assert.equal(response.duplicate,false);
assert.equal((await submit('kaributurismo.com.br','foz',draft('foz-a'))).request_id,response.request_id);
assert.equal((await submit('kaributurismo.com.br','foz',draft('outro-id-mesmo-contato'))).request_id,response.request_id);
let [file]=await rows('SELECT *,end_date::text AS return_date FROM public.travel_files');
assert.equal(file.source_site_request_id,response.request_id);
assert.equal(file.agency_id,a);
assert.equal(file.status,'request_received');
assert.equal(file.requested_amount,'10300.00');
assert.equal(file.return_date,'2027-02-10');
assert.equal(file.passengers_count,4);
assert.equal(file.final_sale_amount,null);
let [item]=await rows('SELECT * FROM public.travel_file_services');
assert.equal(item.quantity,1);
assert.equal(item.passengers_count,4);
assert.equal(item.service_type,'pacote');
assert.equal(item.snapshot.included_services.length,5);
assert.equal(item.status,'requested');
assert.equal(item.sold_amount,null);
let [opp]=await rows('SELECT * FROM public.opportunities');
assert.equal(opp.id,file.opportunity_id);
assert.equal(opp.site_offer_booking_id,file.id);
assert.equal(opp.estimated_value,'10300.00');
assert.equal(opp.site_offer_currency,'BRL');
await rows("UPDATE public.travel_file_services SET requested_amount=1,reconfirmed_amount=9950 WHERE id=$1",[item.id]);
assert.equal((await rows('SELECT requested_amount FROM public.travel_file_services'))[0].requested_amount,'10300.00');
assert.equal((await rows('SELECT estimated_value FROM public.opportunities'))[0].estimated_value,'9950');
assert.equal((await rows('SELECT final_sale_amount FROM public.travel_files'))[0].final_sale_amount,null);
await rows("UPDATE public.travel_file_services SET sold_amount=9800 WHERE id=$1",[item.id]);
assert.equal((await rows('SELECT estimated_value FROM public.opportunities'))[0].estimated_value,'9950');
await rows("UPDATE public.travel_files SET status='in_operation',final_sale_amount=9800 WHERE id=$1",[file.id]);
opp=(await rows('SELECT * FROM public.opportunities'))[0];
assert.equal(opp.estimated_value,'9800');
assert.equal(opp.site_offer_booking_status,'in_operation');
await seed(a,'sem-preco',null,'Por pessoa',{mode:'on_request'});
await seed(a,'sem-base',3000,'Oferta promocional');
await seed(a,'hotel',800,'Por pessoa',{category:'Hospedagem'});
await seed(b,'foz',600,'Por pessoa');
for(const [host,slug,key] of [['kaributurismo.com.br','sem-preco','no-price'],['kaributurismo.com.br','sem-base','no-basis'],['kaributurismo.com.br','hotel','hotel'],['outra.example','foz','off']]) assert.equal((await submit(host,slug,draft(key))).duplicate,false);
assert.equal((await rows('SELECT * FROM public.travel_files')).length,1);
assert.equal((await rows('SELECT * FROM public.opportunities')).length,5);
await seed(a,'duplo',5000,'Tarifa dupla',{pax:2,currency:'USD'});
assert.equal((await submit('kaributurismo.com.br','duplo',draft('dupla'))).duplicate,false);
const [group]=await rows("SELECT currency,requested_amount FROM public.travel_files WHERE currency='USD'");
assert.equal(group.requested_amount,'10000.00');
await rows('UPDATE public.agency_offer_settings SET booking_requests_from_site=true WHERE agency_owner_id=$1',[b]);
await seed(b,'pacote-inacessivel',600,'Por pessoa');
const ineligible=await submit('outra.example','pacote-inacessivel',draft('ineligible'));
assert.equal(ineligible.duplicate,false);
const [ineligibleOpp]=await rows('SELECT o.estimated_value,o.site_offer_booking_id FROM public.opportunities o JOIN public.agency_site_requests r ON r.opportunity_id=o.id WHERE r.id=$1',[ineligible.request_id]);
assert.equal(ineligibleOpp.estimated_value,'2400.00');
assert.equal(ineligibleOpp.site_offer_booking_id,null);
assert.equal((await rows('SELECT * FROM public.travel_files WHERE agency_id=$1',[b])).length,0);
assert.equal((await rows('SELECT * FROM public.travel_file_events')).length,2);
await seed(a,'reserva-falha',400,'Por pessoa');
await rows("UPDATE public.offers SET title='Falha simulada' WHERE slug='reserva-falha'");
await db.exec("ALTER TABLE public.travel_files ADD CHECK (trip_name <> 'Falha simulada')");
const failed=await submit('kaributurismo.com.br','reserva-falha',draft('integration-fail'));
const [fallback]=await rows('SELECT o.estimated_value,o.site_offer_booking_id FROM public.opportunities o JOIN public.agency_site_requests r ON r.opportunity_id=o.id WHERE r.id=$1',[failed.request_id]);
assert.equal(fallback.estimated_value,'1600.00');
assert.equal(fallback.site_offer_booking_id,null);
assert.equal((await rows('SELECT * FROM public.travel_file_services')).length,2);

console.log('PostgreSQL: pedido público, valor por grupo, pacote único, preço original, reconfirmação, venda explícita simulada, deduplicação, permissão, falta de preço/base e isolamento passaram.');
if (process.env.TEST_SITE_PACKAGE_OPS === "1") {
 await db.exec(readFileSync('./scripts/test-site-package-operations-fixture.sql','utf8'));
 await db.exec(readFileSync('./drizzle/migrations/0020_unified_workflow_v2_active_file_definition.sql','utf8').match(/CREATE OR REPLACE FUNCTION public.auto_create_operation_on_close\(\)[\s\S]*?\$function\$;/)[0]);
 await db.exec(readFileSync('./drizzle/migrations/0021_unified_workflow_v2_canonical_active_predicate.sql','utf8'));
 await db.exec(`CREATE TRIGGER trg_auto_create_operation AFTER INSERT OR UPDATE OF stage,stage_id ON public.opportunities
    FOR EACH ROW EXECUTE FUNCTION public.auto_create_operation_on_close();
   CREATE TRIGGER auto_create_sale_on_close AFTER UPDATE ON public.opportunities
    FOR EACH ROW EXECUTE FUNCTION public.handle_opportunity_closed();`);
 await db.exec(readFileSync('./drizzle/migrations/0090_site_package_operations_pilot.sql','utf8'));
 const revisions = process.env.TEST_SITE_PACKAGE_REVISIONS === "1";
 if (revisions) await db.exec(readFileSync('./drizzle/migrations/0092_site_package_revisions.sql','utf8'));
 const actor=async(act) => rows("SELECT set_config('app.actor',$1,false)",[act]);
 const stage=async(fileID) => (await rows("SELECT stage,estimated_value,site_package_next_action FROM public.opportunities WHERE site_offer_booking_id=$1",[fileID]))[0];
 const service=async(fileID) => (await rows("SELECT * FROM public.travel_file_services WHERE file_id=$1",[fileID]))[0];
 const revision=async(fileID, act, amount=null, supplier=null, reason=null, expected=null, included=null, seen=undefined) =>
   (await rows("SELECT public.site_package_operations_apply_revision($1,$2,$3,$4,$5,$6,$7,$8::jsonb) op",
     [fileID,act,amount,supplier,reason,expected,seen===undefined ? (await service(fileID)).updated_at : seen,included ? JSON.stringify(included) : null]))[0].op;
 const action=async(fileID, act, amount=null, supplier=null, reason=null, expected=null) =>
   revisions ? revision(fileID,act,amount,supplier,reason,expected) :
   (await rows("SELECT public.site_package_operations_apply($1,$2,$3,$4,$5,$6) op",[fileID,act,amount,supplier,reason,expected]))[0].op;
 const flag=async(fileID) => (await rows("SELECT public.site_package_operations_status($1) status",[fileID]))[0].status;
 await seed(a,'bonito',2200,'Por pessoa');
 const pkg=await submit('kaributurismo.com.br','bonito',draft('operations-test'));
 const [p]=await rows("SELECT * FROM public.travel_files WHERE source_site_request_id=$1",[pkg.request_id]);
 await actor(a);
 assert.equal((await flag(p.id)).enabled,false);
 await assert.rejects(action(p.id,'check'), /não está disponível/);
 await rows("INSERT INTO private.site_package_operations_pilot VALUES ($1,true)",[a]);
 assert.equal((await flag(p.id)).enabled,true);
 await actor(b);
 await assert.rejects(action(p.id,'check'), /Acesso negado/);
 await actor(a);
 await assert.rejects(rows("UPDATE public.opportunities SET stage='closed' WHERE id=$1",[p.opportunity_id]),/registre o sinal/);
 await assert.rejects(action(p.id,'receipt',1000),/Confirme primeiro/);
 await action(p.id,'check');
 await action(p.id,'unavailable',null,null,'Sem lugar nessa saída');
 assert.equal((await stage(p.id)).site_package_next_action,'unavailable');
 await action(p.id,'conditions',10000);
 if (revisions) await assert.rejects(action(p.id,'book',null,'Operadora fictícia'), /aceitou/);
 await action(p.id,'accept');
 assert.equal((await stage(p.id)).site_package_next_action,'book_supplier');
 await action(p.id,'conditions',9800); // mudança de preço revoga o aceite anterior
 assert.equal((await flag(p.id)).next_action,'waiting_client');
 assert.equal((await stage(p.id)).estimated_value,'9800');
 assert.equal((await service(p.id)).requested_amount,'8800.00');
 await action(p.id,'accept');
 assert.equal((await rows("SELECT count(*) n FROM public.operations"))[0].n,0);
 if (revisions) {
   const current=await service(p.id);
   const original=current.snapshot.included_services;
   await action(p.id,'conditions',9800);
   assert.equal((await flag(p.id)).next_action,'book_supplier','same amount must preserve acceptance');
   const revised=original.map((row,i)=>({ name:i===0 ? 'Hotel alternativo' : row.name || row.type || 'Serviço', type:row.type || '', detail:row.detail || '' }));
   await revision(p.id,'conditions',9800,null,null,null,revised);
   assert.equal((await flag(p.id)).next_action,'waiting_client','same-price replacement requires new acceptance');
   assert.deepEqual((await service(p.id)).snapshot.original_included_services,original);
   assert.equal((await service(p.id)).snapshot.included_services[0].name,'Hotel alternativo');
   await assert.rejects(revision(p.id,'accept',null,null,null,null,null,current.updated_at), /condições mudaram/);
   await assert.rejects(action(p.id,'book',null,'Operadora fictícia'), /aceitou/);
   const [lastReview]=await rows("SELECT payload FROM public.travel_file_events WHERE file_id=$1 AND payload ? 'revised_included_services'",[p.id]);
   assert.equal(lastReview.payload.revised_included_services[0].name,'Hotel alternativo');
   await action(p.id,'accept');
 }
 await action(p.id,'book',null,'Operadora fictícia');
 assert.equal((await service(p.id)).status,'booked');
 if (revisions) await assert.rejects(action(p.id,'conditions',9800), /saiu da conferência/);
 await assert.rejects(action(p.id,'receipt',10001),/até o total/);
 const op=await action(p.id,'receipt',2000);
 assert.equal(await action(p.id,'receipt',2000),op);
 const [opened]=await rows("SELECT * FROM public.operations WHERE id=$1",[op]);
 assert.equal(opened.customer_payment_status,'parcial');
 assert.equal(opened.supplier_payment_status,'pendente');
 assert.equal(opened.site_package_customer_received,'2000.00');
 assert.equal(opened.site_package_customer_total,'9800.00');
 assert.equal((await stage(p.id)).stage,'closed');
 assert.equal((await flag(p.id)).next_action,'in_operation');
 assert.equal((await rows("SELECT count(*) n FROM public.operations"))[0].n,1);
 assert.equal((await rows("SELECT count(*) n FROM public.sales"))[0].n,1);
 const [materialized]=await rows("SELECT * FROM public.operation_services WHERE operation_id=$1",[op]);
 assert.equal(materialized.service_type,'pacote');
 assert.equal(materialized.service_data.included_services.length,5);
 if (revisions) {
   assert.equal(materialized.service_data.included_services[0].name,'Hotel alternativo');
   assert.notEqual((await rows("SELECT included_services FROM public.offers WHERE slug='bonito'"))[0].included_services[0].name,'Hotel alternativo');
 }
 assert.equal(materialized.is_paid,false);
 assert.equal(materialized.is_issued,false);
 await assert.rejects(action(p.id,'receipt',9800,null,null,1000),/recebimento mudou/);
 await action(p.id,'receipt',9800,null,null,2000);
 const [paid]=await rows("SELECT customer_payment_status,supplier_payment_status FROM public.operations WHERE id=$1",[op]);
 assert.equal(paid.customer_payment_status,'pago');
 assert.equal(paid.supplier_payment_status,'pendente');
 await db.exec("GRANT SELECT,UPDATE ON public.operations TO authenticated; SET ROLE authenticated");
 await assert.rejects(rows("UPDATE public.operations SET site_package_customer_received=1000 WHERE id=$1",[op]),/controle da operação/);
 await db.exec("RESET ROLE");

 // General lead supplied by the home form is not enrolled in the feature.
 const ordinary=(await rows("INSERT INTO public.opportunities(user_id,destination,estimated_value) VALUES ($1,'Viagem sob medida',0) RETURNING *",[a]))[0];
 assert.equal(ordinary.site_offer_booking_id,null);
 assert.equal(ordinary.site_package_next_action,null);
 assert.equal((await rows("SELECT count(*) n FROM public.travel_files WHERE opportunity_id=$1",[ordinary.id]))[0].n,0);
 const [other]=await rows("SELECT * FROM public.travel_files WHERE currency='USD'");
 await action(other.id,'conditions',10000);
 if (revisions) await action(other.id,'accept');
 await action(other.id,'book',null,'Operadora fictícia');
 await rows("INSERT INTO public.operations(user_id,opportunity_id) VALUES ($1,$2)",[a,other.opportunity_id]);
 await assert.rejects(action(other.id,'receipt',1000),/já tem uma operação ou venda/);
 assert.equal((await rows("SELECT count(*) n FROM public.operations WHERE opportunity_id=$1",[other.opportunity_id]))[0].n,1);
 console.log("PostgreSQL: piloto isolado, aceite/repreço, fechamento protegido, sinal, saldo, repetição e conflito passaram.");
}
await db.close();
