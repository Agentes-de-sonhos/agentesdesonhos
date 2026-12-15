import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { PGlite } = await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const db = new PGlite();
const agency="a4000000-0000-4000-8000-000000000001", other="a4000000-0000-4000-8000-000000000002", client="a4000000-0000-4000-8000-000000000003";
const read = (path) => readFileSync(path,"utf8");
await db.exec(`
 CREATE SCHEMA private;
 CREATE ROLE anon; CREATE ROLE authenticated;
 CREATE TABLE public.clients(id uuid PRIMARY KEY,name text,status text,updated_at timestamptz);
 CREATE TABLE public.opportunities(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,client_id uuid NOT NULL,destination text,stage text,estimated_value numeric);
 CREATE TABLE public.sales(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,opportunity_id uuid,client_name text,destination text,sale_amount numeric DEFAULT 0,sale_date date,
   client_id uuid,source_quote_id uuid,source_trip_id uuid,source_operation_id uuid,import_provenance jsonb,
   conversion_key text,flow_origin text,updated_at timestamptz);
 CREATE TABLE public.operations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,client_id uuid,opportunity_id uuid,quote_id uuid,trip_id uuid,site_package_currency text);
 CREATE TABLE public.operation_services(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,operation_id uuid,service_type text,name text,supplier text,service_data jsonb,amount numeric,
   source_quote_service_id uuid,source_travel_file_service_id uuid,position integer);
 CREATE TABLE public.quotes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,client_id uuid,opportunity_id uuid,currency text,pricing_mode text,
   package_total_amount numeric,trip_title text,destination text,booking_requests_enabled bool DEFAULT false);
 CREATE TABLE public.quote_services(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),quote_id uuid,service_type text,service_data jsonb,description text,
   option_label text,order_index int,amount numeric,choice_group_id uuid,selection_mode text DEFAULT 'optional');
 CREATE TABLE public.trips(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,client_id uuid,opportunity_id uuid);
 CREATE TABLE public.trip_services(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),trip_id uuid,service_type text,service_data jsonb,order_index int);
 CREATE TABLE public.tour_operators(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid);
 CREATE TABLE public.travel_files(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),opportunity_id uuid,status text);
 CREATE TABLE public.sale_products(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),sale_id uuid NOT NULL REFERENCES public.sales(id),
   user_id uuid NOT NULL,product_type text,description text,sale_price numeric NOT NULL CHECK(sale_price>0),cost_price numeric NOT NULL,
   commission_type text,commission_value numeric,non_commissionable_taxes numeric,received_amount numeric,
   received_date date,supplier_name text,operator_id uuid,source_kind text,source_service_id uuid,
   source_operation_service_id uuid UNIQUE,source_travel_file_service_id uuid UNIQUE,source_provenance jsonb,internal_notes text);
 CREATE TABLE public.income_entries(product_id uuid,amount numeric);
 CREATE FUNCTION public.agency_has_entitlement(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
 CREATE FUNCTION public.travel_file_is_active(text) RETURNS boolean LANGUAGE sql AS $$ SELECT $1 <> 'cancelled' $$;
 CREATE FUNCTION fixture_auto_operation() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN
  IF NEW.stage='closed' AND OLD.stage<>'closed' AND NOT EXISTS(SELECT 1 FROM operations WHERE opportunity_id=NEW.id) THEN
   INSERT INTO operations(user_id,client_id,opportunity_id) VALUES(NEW.user_id,NEW.client_id,NEW.id);
  END IF;
  RETURN NEW;
 END $$;
 CREATE FUNCTION fixture_recalculate_sold() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN
   UPDATE sales SET sale_amount=(SELECT sum(sale_price) FROM sale_products WHERE sale_id=NEW.sale_id) WHERE id=NEW.sale_id;
   IF NEW.commission_value>0 THEN INSERT INTO income_entries VALUES(NEW.id,NEW.commission_value); END IF;
   RETURN NEW;
 END $$;
 CREATE TRIGGER sale_products_sync_sale_amount AFTER INSERT ON public.sale_products FOR EACH ROW EXECUTE FUNCTION fixture_recalculate_sold();
`);
await db.exec(read('drizzle/migrations/0021_unified_workflow_v2_canonical_active_predicate.sql'));
await db.exec(read('drizzle/migrations/0017_unified_workflow_v2_corrections.sql').match(/CREATE OR REPLACE FUNCTION public.canonical_sale_product_type[\s\S]*?\$function\$;/)[0]);
await db.exec("CREATE TRIGGER auto_create_sale_on_close AFTER UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.handle_opportunity_closed(); CREATE TRIGGER trg_auto_create_operation AFTER UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION fixture_auto_operation()");
await db.exec(read("drizzle/migrations/0091_copy_closed_opportunity_services.sql"));
const q=async(sql,args=[]) => (await db.query(sql,args)).rows;
await q("INSERT INTO clients VALUES ($1,'Cliente fictício','lead',now())",[client]);
const opportunity = async (amount=0) => (await q("INSERT INTO opportunities(user_id,client_id,destination,stage,estimated_value) VALUES ($1,$2,'Foz','in_service',$3) RETURNING id",[agency,client,amount]))[0].id;
const quote = async (id,currency="BRL",mode="itemized",owner=agency,options=false) => (await q("INSERT INTO quotes(user_id,client_id,opportunity_id,currency,pricing_mode,package_total_amount,destination,booking_requests_enabled) VALUES ($1,$2,$3,$4,$5,3900,'Foz',$6) RETURNING id",[owner,client,id,currency,mode,options]))[0].id;
const service = async (qid,amount,title,kind="hotel",mode="optional",group=null) => q("INSERT INTO quote_services(quote_id,service_type,description,service_data,order_index,amount,selection_mode,choice_group_id) VALUES ($1,$2,$3,'{}',0,$4,$5,$6)",[qid,kind,title,amount,mode,group]);
const close = async (id) => {
 await q("UPDATE opportunities SET stage='closed' WHERE id=$1",[id]);
 return (await q("SELECT * FROM sales WHERE opportunity_id=$1",[id]))[0];
};
const products = async (id) => q("SELECT * FROM sale_products WHERE sale_id=$1 ORDER BY product_type",[id]);

// General request with no service is unaffected.
const empty=await close(await opportunity(1200)); assert.equal(empty.sale_amount,"1200"); assert.equal((await products(empty.id)).length,0);

// A quote is imported even though the operation is created later by the existing trigger.
const o=await opportunity(1000),qt=await quote(o);
await service(qt,700,"Hotel da proposta");
await service(qt,300,"Traslado contratado","transfer");
const foreignQuote=await quote(o,"BRL","itemized",other);
await service(foreignQuote,2000,"Nunca usar este serviço");
const s=await close(o), pair=await products(s.id);
assert.equal(s.sale_amount,"1000.00");
assert.equal(s.source_quote_id,qt);
assert.deepEqual(pair.map(x=>x.product_type),["hotel","transfer"]);
assert.deepEqual(pair.map(x=>x.commission_value),["0","0"]);
await q("UPDATE opportunities SET stage='in_service' WHERE id=$1",[o]); await close(o);
assert.equal((await q("SELECT * FROM sales WHERE opportunity_id=$1",[o])).length,1);
assert.equal((await products(s.id)).length,2);

// Duplicate or conflicting quote versions are not selected by date.
const amb=await opportunity(1600);
await service(await quote(amb),1000,"Versão 1"); await service(await quote(amb),600,"Versão 2");
const noGuess=await close(amb); assert.equal(noGuess.import_provenance.review,"multiple_sources");
assert.equal(noGuess.sale_amount,"1600"); assert.equal((await products(noGuess.id)).length,0);

// Missing/foreign price appears as a pending linked service, not a zero accounting item.
const foreign=await opportunity(2700);
await service(await quote(foreign,"USD"),540,"Passeio em dólar","attraction");
const pending=await close(foreign);
assert.equal((await products(pending.id)).length,0); assert.equal(pending.sale_amount,"2700");
assert.equal(pending.import_provenance.pending_services[0].currency,"USD");
assert.equal(pending.import_provenance.pending_services[0].description,"Passeio em dólar");

// Quote selections and cancellations are not treated as sold items.
const opt=await opportunity(900), qo=await quote(opt,"BRL","itemized",agency,true);
await service(qo,900,"Serviço obrigatório","hotel","required");
await service(qo,600,"Opcional não escolhido","transfer");
const so=await close(opt); assert.equal(so.import_provenance.review,"quote_options_pending");
assert.deepEqual((await products(so.id)).map(x=>x.description),["Serviço obrigatório"]);

// An explicitly priced package is a single product, includes component descriptions.
const pack=await opportunity(3900), qp=await quote(pack,"BRL","package");
await service(qp,1300,"Hotel"); await service(qp,2600,"Voo","flight");
const ps=await close(pack); const pp=await products(ps.id);
assert.equal(pp.length,1); assert.equal(pp[0].product_type,"pacote"); assert.equal(pp[0].sale_price,"3900.00");
assert.match(pp[0].source_provenance.included_services,/Hotel/);

// Existing operation contents win, including the confirmed-signal package price.
const p=await opportunity(9800); const [operation]=await q("INSERT INTO operations(user_id,client_id,opportunity_id,site_package_currency) VALUES ($1,$2,$3,'BRL') RETURNING id",[agency,client,p]);
await q("INSERT INTO operation_services(operation_id,user_id,service_type,name,amount,service_data) VALUES ($1,$2,'pacote','Pacote Bonito',9800,'{}'), ($1,$2,'hotel','Hotel cancelado',13300,'{\"cancelled\":true}'), ($1,$3,'hotel','Outra agência',9000,'{}')",[operation.id,agency,other]);
const fromOperation=await close(p); const pp2=await products(fromOperation.id);
assert.equal(pp2.length,1); assert.equal(pp2[0].description,"Pacote Bonito"); assert.equal(pp2[0].sale_price,"9800.00");
assert.equal(fromOperation.source_operation_id,operation.id);

// Wallet price and an imported adjustment do not overwrite the CRM aggregate.
const wo=await opportunity(2000); const [wallet]=await q("INSERT INTO trips(user_id,client_id,opportunity_id) VALUES ($1,$2,$3) RETURNING id",[agency,client,wo]);
await q("INSERT INTO trip_services(trip_id,service_type,service_data) VALUES ($1,'car_rental','{\"title\":\"Carro\",\"total_price\":1500,\"currency\":\"BRL\"}'), ($1,'insurance','{\"title\":\"Seguro sem preço\"}')",[wallet.id]);
const ws=await close(wo); assert.equal(ws.sale_amount,"2000"); assert.equal(ws.import_provenance.review,"review_amount"); assert.equal(ws.import_provenance.pending_services.length,1);
assert.equal((await products(ws.id))[0].product_type,"locacao");

// Manual and V2 inserts are not touched.
const unclosed=await opportunity();
await q("INSERT INTO sales(user_id,client_id,opportunity_id,flow_origin) VALUES ($1,$2,$3,'travel_file_v2'), ($1,$2,$3,'manual')",[agency,client,unclosed]);
assert.equal((await q("SELECT count(*) n FROM income_entries"))[0].n,0);
assert.equal((await q("SELECT has_function_privilege('authenticated','private.copy_closed_opportunity_services()','EXECUTE') AS access"))[0].access,false);
console.log("PostgreSQL: operações, orçamento, carteira, pacote, ambiguidades, multimoeda, pendências, deduplicação, isolamento e comissão sem lançamento.");
await db.close();
