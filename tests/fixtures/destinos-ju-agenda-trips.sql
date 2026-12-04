-- Isolated PostgreSQL fixture. Do not run this fixture on a project database.
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
CREATE TABLE public.agency_membership (user_id uuid PRIMARY KEY, agency_id uuid NOT NULL);
CREATE TABLE public.agency_public_domains (
  hostname text PRIMARY KEY, user_id uuid NOT NULL, is_active boolean, admin_portal_enabled boolean
);
CREATE TABLE public.trips (
  id uuid PRIMARY KEY, user_id uuid NOT NULL, client_name text, destination text,
  start_date date, end_date date, access_password text
);
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.agency_admin_access_check(text) RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object('allowed', auth.uid() <> '00000000-0000-0000-0000-000000000006')
$$;
CREATE FUNCTION public.can_team(text) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT $1 = 'agenda.view' AND auth.uid() <> '00000000-0000-0000-0000-000000000005'
$$;
INSERT INTO public.agency_public_domains VALUES
 ('www.destinoscomaju.com.br','00000000-0000-0000-0000-000000000001',true,true),
 ('destinoscomaju.com.br','00000000-0000-0000-0000-000000000001',true,true),
 ('other.test','00000000-0000-0000-0000-000000000004',true,true);
INSERT INTO public.agency_membership VALUES
 ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001');
INSERT INTO public.trips SELECT
 format('00000000-0000-0000-0000-%s', lpad(n::text,12,'0'))::uuid,
 format('00000000-0000-0000-0000-%s', lpad(n::text,12,'0'))::uuid,
 'Synthetic client', 'Destination ' || n, '2027-04-02', '2027-04-08', 'not projected'
 FROM generate_series(1,4) n;
