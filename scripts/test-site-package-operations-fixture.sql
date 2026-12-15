CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.actor',true),'')::uuid $$;
CREATE FUNCTION public.can_team(text) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT auth.uid() IS NOT NULL AND $1 IS DISTINCT FROM nullif(current_setting('app.deny',true),'') $$;
CREATE FUNCTION public.agency_has_entitlement(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
CREATE FUNCTION public.travel_file_is_active(text) RETURNS boolean LANGUAGE sql AS $$ SELECT $1 NOT IN ('cancelled','trip_completed') $$;
CREATE FUNCTION private.assert_travel_file_access(_file_id uuid, _perm text) RETURNS public.travel_files LANGUAGE plpgsql AS $$
DECLARE f public.travel_files;
BEGIN
 SELECT * INTO f FROM public.travel_files WHERE id=_file_id
  AND (agency_id=auth.uid() OR agency_id::text=current_setting('app.test_team_agency',true)) AND public.can_team(_perm);
 IF NOT FOUND THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
 RETURN f;
END $$;
ALTER TABLE public.opportunities ADD COLUMN stage text DEFAULT 'new_contact', ADD COLUMN stage_id uuid, ADD COLUMN passengers_count int DEFAULT 4;
ALTER TABLE public.clients ADD COLUMN status text DEFAULT 'lead', ADD COLUMN updated_at timestamptz;
ALTER TABLE public.travel_files ADD COLUMN operation_id uuid, ADD COLUMN confirmed_at timestamptz;
ALTER TABLE public.travel_file_services ADD COLUMN supplier_name text, ADD COLUMN updated_at timestamptz;
CREATE TABLE public.pipeline_stages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,name text,legacy_key text,is_default boolean,position int);
CREATE TABLE public.opportunity_history(opportunity_id uuid,from_stage text,to_stage text);
CREATE TABLE public.operations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,client_id uuid,opportunity_id uuid,title text,
 destination text,travel_start_date date,travel_end_date date,passengers_count int,sale_amount numeric,
 stage text,payment_status text,customer_payment_status text,supplier_payment_status text,position int,
 travel_file_id uuid UNIQUE,conversion_key text,flow_origin text,updated_at timestamptz, UNIQUE (user_id,conversion_key)
);
CREATE TABLE public.operation_services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),operation_id uuid REFERENCES public.operations(id),user_id uuid,
 source_travel_file_service_id uuid UNIQUE,service_type text,name text,supplier text,destination text,start_date date,end_date date,
 amount numeric,service_data jsonb,is_confirmed boolean,is_paid boolean,is_issued boolean,is_delivered boolean,position int
);
CREATE TABLE public.sales (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,client_id uuid,client_name text,destination text,
 sale_amount numeric,opportunity_id uuid,sale_date date,travel_file_id uuid,conversion_key text,flow_origin text,
 UNIQUE (user_id,conversion_key)
);
CREATE FUNCTION public.import_booking_request_into_operation(uuid) RETURNS void LANGUAGE sql AS $$ SELECT NULL::void $$;
