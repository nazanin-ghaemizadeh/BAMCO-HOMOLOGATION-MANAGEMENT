do $$declare definition text;begin
select pg_get_functiondef('hm_private.touch()'::regprocedure) into definition;
definition=replace(definition,'''document_id'',''previous_id''','''document_id'',''emission_id'',''previous_id''');
definition=replace(definition,'when ''document_id'' then ''hm_documents'' else','when ''document_id'' then ''hm_documents'' when ''emission_id'' then ''hm_emissions'' else');
execute definition;
select pg_get_functiondef('hm_private.validate_file()'::regprocedure) into definition;
definition=replace(definition,'''rules'',''actions''','''rules'',''actions'',''links''');execute definition;
end$$;
alter table public.hm_links add constraint hm_link_title check(coalesce(trim(data->>'title'),'')<>'');
