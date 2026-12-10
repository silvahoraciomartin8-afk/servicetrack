\set ON_ERROR_STOP 1
grant all on all tables in schema public to authenticated, service_role;
grant select on all tables in schema public to anon;
grant all on all sequences in schema public to authenticated;
grant all on storage.objects to authenticated;
insert into auth.users (id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','a@x.com','{"full_name":"Ana","business_name":"Electro Ana"}'),
 ('00000000-0000-0000-0000-00000000000b','b@x.com','{"full_name":"Beto"}'),
 ('00000000-0000-0000-0000-00000000000c','admin@x.com','{"full_name":"Admin"}');
update public.profiles set is_admin = true where email='admin@x.com';
select name, (select plan_id from subscriptions s where s.business_id=b.id) from businesses b;

-- Usuario A
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false), set_config('request.jwt.claim.role','authenticated',false);
select id as bid_a from businesses \gset
insert into clients (business_id, first_name, last_name, phone, address, city)
  select :'bid_a', 'Cliente'||g, 'Apellido', '11-'||g, 'Calle '||g, 'CABA' from generate_series(1,10) g;
do $$ begin
  insert into clients (business_id, first_name) select id,'Once' from businesses;
  raise exception 'NO LIMIT!';
exception when others then if sqlerrm like 'PLAN_LIMIT_CLIENTS%' then raise notice 'OK limite clientes: %', sqlerrm; else raise; end if; end $$;
select id as cid from clients limit 1 \gset
insert into quotes (business_id, client_id, number, valid_until, status, sent_at) values (:'bid_a', :'cid', 0, current_date+10, 'sent', now()-interval '5 days') returning number, id as qid \gset
insert into quote_items (quote_id, business_id, kind, description, quantity, unit_price) values (:'qid', :'bid_a','labor','Instalación',1,10000),(:'qid', :'bid_a','material','Cable 2.5mm',10,500);
update quotes set labor_subtotal=10000, materials_subtotal=5000, total=15000 where id=:'qid';
insert into quotes (business_id, client_id, number, valid_until) select :'bid_a', :'cid', 0, current_date+1 from generate_series(1,4);
select array_agg(number order by number) as numeros from quotes;
do $$ begin
  insert into quotes (business_id, client_id, number, valid_until) select b.id, (select id from clients limit 1), 0, current_date from businesses b;
  raise exception 'NO LIMIT!';
exception when others then if sqlerrm like 'PLAN_LIMIT_QUOTES%' then raise notice 'OK limite presupuestos'; else raise; end if; end $$;
-- respuesta pública
reset role; set role anon; select set_config('request.jwt.claim.sub','',false), set_config('request.jwt.claim.role','anon',false);
reset role;
select share_token as tok from quotes where number = 1 and business_id = :'bid_a' \gset
set role anon;
select (get_public_quote(:'tok'))->'business'->>'name' as public_business;
select count(*) as anon_sees_clients from clients;
select respond_public_quote(:'tok', true);
reset role; set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false), set_config('request.jwt.claim.role','authenticated',false);
select status from quotes where id=:'qid';
select convert_quote_to_service(:'qid', current_date - 2, null) as sid \gset
select service_type, status, total_price, materials_used from services where id=:'sid';
update services set status='completed' where id=:'sid';
select completed_at is not null as completed_set from services where id=:'sid';
insert into visits (business_id, client_id, scheduled_at, address) values (:'bid_a', :'cid', now()+interval '3 hours', 'Calle 1');
insert into services (business_id, client_id, service_type, status, service_date) values (:'bid_a', :'cid', 'Reparación', 'scheduled', current_date - 3);
select refresh_notifications(:'bid_a') as notifs_creadas;
select refresh_notifications(:'bid_a') as notifs_repetidas;
select type, title from notifications order by type;
select dashboard_stats(:'bid_a') - 'monthly' as stats;
-- intentar hacerse admin
do $$ begin update profiles set is_admin=true where id=auth.uid(); raise exception 'ESCALATION!'; exception when others then if sqlerrm='No autorizado' then raise notice 'OK no puede hacerse admin'; else raise; end if; end $$;
do $$ begin update businesses set status='suspended'; raise exception 'BAD'; exception when others then if sqlerrm like 'No autorizado%' then raise notice 'OK no cambia status'; else raise; end if; end $$;
-- técnico extra en plan gratis
do $$ begin insert into technicians (business_id,name) select id,'Otro' from businesses; raise exception 'NO LIMIT'; exception when others then if sqlerrm like 'PLAN_LIMIT_TECH%' then raise notice 'OK limite tecnicos'; else raise; end if; end $$;
-- storage
insert into storage.objects (bucket_id, name) values ('logos', :'bid_a' || '/logo.png');

-- Usuario B: aislamiento
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
select (select count(*) from clients) c, (select count(*) from quotes) q, (select count(*) from services) s, (select count(*) from visits) v, (select count(*) from notifications) n, (select count(*) from businesses) b;
update clients set first_name='HACK';
select count(*) as a_hackeados from clients where first_name='HACK';
do $$ begin insert into clients (business_id, first_name) values ('00000000-0000-0000-0000-000000000000'::uuid,'x'); exception when others then raise notice 'OK B no inserta en otro negocio: %', sqlerrm; end $$;
do $$ begin insert into storage.objects (bucket_id, name) select 'service-photos', b.id || '/x.jpg' from businesses b where false; end $$;
select count(*) as b_ve_storage_fotos from storage.objects where bucket_id='service-photos';
do $$ begin perform admin_overview(); raise exception 'BAD'; exception when others then if sqlerrm='No autorizado' then raise notice 'OK B no es admin'; else raise; end if; end $$;

-- Admin
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c',false);
select (select count(*) from clients) admin_ve_clientes, (select count(*) from businesses) admin_ve_negocios;
select admin_overview() - 'revenue_by_month';
select business_name, owner_email, plan_id, clients_count from admin_accounts(null);
update businesses set status='suspended' where id=:'bid_a';
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
do $$ begin insert into visits (business_id, client_id, scheduled_at) select b.id, (select id from clients limit 1), now() from businesses b; raise exception 'BAD'; exception when others then if sqlerrm like '%row-level security%' then raise notice 'OK suspendido no escribe'; else raise; end if; end $$;
select count(*) as suspendido_lee_clientes from clients;
