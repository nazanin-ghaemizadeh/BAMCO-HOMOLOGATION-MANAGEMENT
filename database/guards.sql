create function hm_private.guard_approved() returns trigger language plpgsql set search_path='' as $$begin
if tg_op='UPDATE' and old.data->>'status' in ('تأییدشده','پذیرفته‌شده') and new.data is distinct from old.data and hm_private.role() not in ('admin','homologation','technical') then raise exception 'Approved content requires a homologation reviewer';end if;return new;end$$;
create trigger hm_approved_doc before update on public.hm_documents for each row execute function hm_private.guard_approved();
create trigger hm_approved_change before update on public.hm_changes for each row execute function hm_private.guard_approved();
create trigger hm_member_log after insert or update or delete on public.hm_members for each row execute function hm_private.audit();
create unique index hm_standard_code_unique on public.hm_standards(lower(data->>'code'));
create unique index hm_component_code_unique on public.hm_components(lower(data->>'code'));
create unique index hm_bom_component_unique on public.hm_bom(case_id,component_id);
create function hm_private.validate_file() returns trigger language plpgsql set search_path='' as $$declare found_id uuid;begin
if new.entity not in ('standards','versions','clauses','catalog','components','mappings','cases','requirements','bom','plans','emissions','pollutants','documents','revisions','changes','items','rules','actions') then raise exception 'Unknown attachment entity';end if;
execute format('select id from public.%I where id=$1','hm_'||new.entity) into found_id using new.record_id;
if found_id is null then raise exception 'Attachment record not found';end if;return new;end$$;
create trigger hm_file_parent before insert on public.hm_files for each row execute function hm_private.validate_file();
alter policy hm_member_read on public.hm_members to authenticated using((select hm_private.role()) is not null);
