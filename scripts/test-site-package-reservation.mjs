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
await db.close();
