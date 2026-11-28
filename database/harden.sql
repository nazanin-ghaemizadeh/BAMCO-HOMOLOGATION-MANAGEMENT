-- Harden RPC privilege inheritance and preserve approved version snapshots.
alter function public.hm_grant_member(text,text,text) set schema hm_private;
create function public.hm_grant_member(email_address text,display_name text,member_role text) returns void language sql security invoker set search_path='' as $$select hm_private.hm_grant_member(email_address,display_name,member_role)$$;
revoke all on function public.hm_grant_member(text,text,text) from public,anon;
grant execute on function public.hm_grant_member(text,text,text) to authenticated;
create or replace function hm_private.hm_grant_member(email_address text,display_name text,member_role text) returns void language plpgsql security definer set search_path='' as $$declare uid uuid;begin
if auth.uid() is null or hm_private.role() is distinct from 'admin' then raise exception 'Not authorized';end if;
select id into uid from auth.users where lower(email)=lower(email_address);if uid is null then raise exception 'Account not found. Use an existing assessment account.';end if;
insert into public.hm_members(user_id,name,role) values(uid,display_name,member_role) on conflict(user_id) do update set name=excluded.name,role=excluded.role,active=true;
insert into public.hm_audit(entity,record_id,actor,action,new_value) values('hm_members',uid,auth.uid(),'GRANT',jsonb_build_object('role',member_role));end$$;
revoke all on function hm_private.hm_grant_member(text,text,text) from public,anon;
grant execute on function hm_private.hm_grant_member(text,text,text) to authenticated;
revoke all on function hm_private.role() from public,anon;
update public.hm_members set name='نازنین' where user_id='3a7e8186-c99c-49eb-9bdc-a8d5d9715b5e';
create or replace function hm_private.touch() returns trigger language plpgsql set search_path='' as $$declare obj jsonb;v jsonb;prev jsonb;ref_case uuid; field text; target text;begin
obj=to_jsonb(new);prev=to_jsonb(old);
if tg_op='UPDATE' then new.revision=old.revision+1;end if;new.updated_at=now();
if new.data->>'status' in ('تأییدشده','پذیرفته‌شده') and (tg_op='INSERT' or old.data->>'status' is distinct from new.data->>'status') and hm_private.role() not in ('admin','homologation','technical') and auth.uid() is not null then raise exception 'Approval requires a homologation reviewer';end if;
if tg_table_name='hm_emissions' and (coalesce(new.data->>'approved_grade','')<>'' or new.data->>'status'='تأییدشده') and (obj->>'document_id' is null or coalesce(new.data->>'authority','')='' or coalesce(new.data->>'decision_date','')='') then raise exception 'Final emission grade requires authority, decision date and document';end if;
if tg_table_name='hm_plans' then
if new.data->>'start'>new.data->>'end' and new.data->>'end'<>'' then raise exception 'Invalid date range';end if;
if new.data->>'status'='برنامه‌ریزی‌شده' and coalesce(new.data->>'start','')='' then raise exception 'Scheduled test requires a confirmed date';end if;
if tg_op='UPDATE' and old.data->>'start' is distinct from new.data->>'start' and coalesce(new.data->>'schedule_reason','')='' then raise exception 'Schedule change requires a reason';end if;end if;
if obj->>'version_id' is not null then
if tg_op='INSERT' or obj->>'version_id' is distinct from prev->>'version_id' then
select to_jsonb(x) into v from public.hm_versions x where id=(obj->>'version_id')::uuid;new.data=jsonb_set(new.data,'{_version_snapshot}',v);else new.data=jsonb_set(new.data,'{_version_snapshot}',coalesce(old.data->'_version_snapshot','null'));end if;end if;
if obj->>'case_id' is not null then
foreach field in array array['requirement_id','plan_id','change_id','document_id','previous_id'] loop
if obj->>field is not null then
target=case field when 'requirement_id' then 'hm_requirements' when 'plan_id' then 'hm_plans' when 'change_id' then 'hm_changes' when 'document_id' then 'hm_documents' else 'hm_plans' end;
execute format('select case_id from public.%I where id=$1',target) into ref_case using (obj->>field)::uuid;
if ref_case is distinct from (obj->>'case_id')::uuid then raise exception 'Reference belongs to a different vehicle case';end if;end if;end loop;end if;
if tg_table_name='hm_rules' and new.data->>'status'='تأییدشده' and (coalesce(new.data->>'source','')='' or coalesce(new.data->>'clause','')='' or coalesce(new.data->>'reviewed_at','')='') then raise exception 'Verified rule requires source, clause and review date';end if;
return new;end$$;
alter table public.hm_standards add constraint required_code check (coalesce(trim(data->>'code'),'')<>'');
alter table public.hm_standards add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_standards add constraint required_english check (coalesce(trim(data->>'english'),'')<>'');
alter table public.hm_versions add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_clauses add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_catalog add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_components add constraint required_code check (coalesce(trim(data->>'code'),'')<>'');
alter table public.hm_components add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_mappings add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_cases add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_cases add constraint required_type check (coalesce(trim(data->>'type'),'')<>'');
alter table public.hm_cases add constraint required_category check (coalesce(trim(data->>'category'),'')<>'');
alter table public.hm_cases add constraint required_market check (coalesce(trim(data->>'market'),'')<>'');
alter table public.hm_cases add constraint required_owner check (coalesce(trim(data->>'owner'),'')<>'');
alter table public.hm_requirements add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_bom add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_plans add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_plans add constraint required_owner check (coalesce(trim(data->>'owner'),'')<>'');
alter table public.hm_emissions add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_emissions add constraint required_target_grade check (coalesce(trim(data->>'target_grade'),'')<>'');
alter table public.hm_pollutants add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_pollutants add constraint required_measured check (coalesce(trim(data->>'measured'),'')<>'');
alter table public.hm_pollutants add constraint required_unit check (coalesce(trim(data->>'unit'),'')<>'');
alter table public.hm_pollutants add constraint required_limit check (coalesce(trim(data->>'limit'),'')<>'');
alter table public.hm_pollutants add constraint required_limit_unit check (coalesce(trim(data->>'limit_unit'),'')<>'');
alter table public.hm_documents add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_revisions add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_revisions add constraint required_reason check (coalesce(trim(data->>'reason'),'')<>'');
alter table public.hm_changes add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_changes add constraint required_reason check (coalesce(trim(data->>'reason'),'')<>'');
alter table public.hm_changes add constraint required_owner check (coalesce(trim(data->>'owner'),'')<>'');
alter table public.hm_items add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_items add constraint required_old_value check (coalesce(trim(data->>'old_value'),'')<>'');
alter table public.hm_items add constraint required_new_value check (coalesce(trim(data->>'new_value'),'')<>'');
alter table public.hm_rules add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_rules add constraint required_parameter check (coalesce(trim(data->>'parameter'),'')<>'');
alter table public.hm_actions add constraint required_title check (coalesce(trim(data->>'title'),'')<>'');
alter table public.hm_actions add constraint required_owner check (coalesce(trim(data->>'owner'),'')<>'');
