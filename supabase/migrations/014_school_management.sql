-- School management tools (admin only). One table holds the records of every tool; each call checks the admin role.
create table if not exists app.qms_items(
  id bigint generated always as identity primary key,
  tool text not null, data jsonb not null default '{}'::jsonb, status text not null default '',
  log jsonb not null default '[]'::jsonb, created_by text, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz);
alter table app.qms_items enable row level security;
revoke all on app.qms_items from public, anon, authenticated;
create index if not exists qms_items_tool on app.qms_items(tool, id desc) where deleted_at is null;

create or replace function public.portal_qms_counts(p_token uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin perform app.admin(p_token);
  return coalesce((select jsonb_object_agg(tool, n) from (select tool, count(*) n from app.qms_items where deleted_at is null group by tool) x), '{}'::jsonb);
end $f$;

create or replace function public.portal_qms_list(p_token uuid, p_tools text[]) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin perform app.admin(p_token);
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'tool',tool,'d',data,'s',status,'log',log,'at',created_at,'up',updated_at) order by id desc)
    from app.qms_items where tool = any(p_tools) and deleted_at is null), '[]'::jsonb);
end $f$;

create or replace function public.portal_qms_save(p_token uuid, p_id bigint, p_tool text, p_data jsonb, p_status text, p_up timestamptz default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text; nm text; r app.qms_items; i bigint; e jsonb;
begin v := app.admin(p_token); select name into nm from app.users where id = v;
  if p_tool is null or p_tool !~ '^[a-z]{2,20}$' or p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 60000 or length(coalesce(p_status,'')) > 20 then raise exception 'bad_form' using errcode = 'P0001'; end if;
  e := jsonb_build_object('at',now(),'by',nm,'s',coalesce(p_status,''));
  if p_id is null then
    if (select count(*) from app.qms_items where tool = p_tool and deleted_at is null) >= 20000 then raise exception 'too_many' using errcode = 'P0001'; end if;
    insert into app.qms_items(tool,data,status,log,created_by) values (p_tool,p_data,coalesce(p_status,''),jsonb_build_array(e),v) returning id into i;
  else
    select * into r from app.qms_items where id = p_id and tool = p_tool and deleted_at is null for update;
    if r.id is null then raise exception 'gone' using errcode = 'P0001'; end if;
    if p_up is not null and r.updated_at <> p_up then raise exception 'changed' using errcode = 'P0001'; end if;
    update app.qms_items set data = p_data, status = coalesce(p_status,''), updated_at = clock_timestamp(),
      log = (case when jsonb_array_length(r.log) >= 30 then r.log - 0 else r.log end) || jsonb_build_array(e) where id = p_id; i := p_id;
  end if;
  return jsonb_build_object('id',i);
end $f$;

create or replace function public.portal_qms_add(p_token uuid, p_tool text, p_rows jsonb, p_status text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare x jsonb; n int := 0;
begin perform app.admin(p_token);
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 1000 then raise exception 'bad_form' using errcode = 'P0001'; end if;
  for x in select * from jsonb_array_elements(p_rows) loop perform public.portal_qms_save(p_token,null,p_tool,x,p_status,null); n := n + 1; end loop;
  return jsonb_build_object('n',n);
end $f$;

create or replace function public.portal_qms_del(p_token uuid, p_id bigint, p_undo boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin perform app.admin(p_token);
  update app.qms_items set deleted_at = case when p_undo then null else now() end where id = p_id;
  if not found then raise exception 'gone' using errcode = 'P0001'; end if;
  return jsonb_build_object('ok',true);
end $f$;
