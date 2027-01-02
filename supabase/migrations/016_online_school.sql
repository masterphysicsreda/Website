-- Online school: the switch, the emergency schedule, online classes and who pressed Join.
-- Settings key 'online' holds the switch, 'onlsched' the emergency schedule. Meeting links are given only by portal_onl_join.
create table if not exists app.online_classes(
  id bigint generated always as identity primary key, grade text not null, subject text not null, course text, title text not null default '',
  day date not null, t_from time not null, t_to time not null, per int, platform text not null check (platform in ('teams','meet','zoom','other')), pname text not null default '',
  link text not null, pass text not null default '', note text not null default '', owner text references app.users(id) on delete set null, owner_name text not null default '',
  stopped boolean not null default false, why text not null default '', upd_by text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (t_to > t_from));
create index if not exists online_classes_day on app.online_classes(day, grade);
create table if not exists app.online_joins(class_id bigint references app.online_classes(id) on delete cascade, user_id text references app.users(id) on delete cascade, at timestamptz not null default now(), primary key(class_id,user_id));
alter table app.online_classes enable row level security; alter table app.online_joins enable row level security;
revoke all on app.online_classes, app.online_joins from public, anon, authenticated;

create or replace function app.onl_cfg() returns jsonb language sql stable security definer set search_path to '' as $f$ select coalesce((select v from app.settings where k='online'),'{"on":false}'::jsonb) $f$;
create or replace function app.onl_active(p_day date) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce(c->>'on','') = 'true' and p_day >= coalesce((c->>'from')::date,p_day) and p_day <= coalesce((c->>'to')::date,p_day) from (select app.onl_cfg() c) x $f$;
-- the admin, and each role the admin ticked for it in School roles
create or replace function app.onl_ctl(p_user text) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((select u.role = 'admin' or (u.role = 'teacher' and app.may(u.id,'onlctl',false)) from app.users u where u.id = p_user and u.status = 'active'),false) $f$;
create or replace function app.onl_ok(p_platform text, p_link text) returns boolean language sql immutable set search_path to '' as $f$
  select length(p_link) <= 1000 and p_link ~ '^https://[^\s<>"'']+$' and case p_platform when 'teams' then p_link ~* '^https://teams\.(microsoft\.com|live\.com|cloud\.microsoft)/'
    when 'meet' then p_link ~* '^https://meet\.google\.com/' when 'zoom' then p_link ~* '^https://([a-z0-9-]+\.)*zoom\.(us|com)/' else p_platform = 'other' end $f$;
revoke all on function app.onl_cfg(), app.onl_active(date), app.onl_ctl(text), app.onl_ok(text,text) from public, anon, authenticated;

create or replace function app.site_for(p_user text) returns jsonb language sql stable security definer set search_path to '' as $f$
  select (case when u.role = 'admin' then x.v
    when coalesce(app.post_of(p_user),'teacher') = 'teacher' then x.v - 'roles'
    else (x.v - 'roles') || jsonb_build_object('post',app.post_of(p_user),'branch',(select p.branch from app.posts p where p.user_id = p_user),'absview',app.abs_reads(p_user))
      || (select jsonb_object_agg(k,app.may(p_user,k,false)) from unnest(array['reqteach','absteach','staffteach','selfteach','trainteach','onlctl']) k) end)
    || jsonb_build_object('online', app.onl_cfg() - 'log')
  from app.users u, (select coalesce((select s.v from app.settings s where s.k = 'site'),'{}'::jsonb) v) x where u.id = p_user $f$;

create or replace function public.portal_onl_start(p_token uuid, p_from date, p_to date) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text; u app.users; ctl boolean; sc jsonb; st boolean;
begin v := app.uid(p_token); select * into u from app.users where id = v; if u.status <> 'active' then raise exception 'not_allowed' using errcode='P0001'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 45 then raise exception 'bad_form' using errcode='P0001'; end if;
  ctl := app.onl_ctl(v); st := u.role = 'student'; sc := coalesce((select s.v from app.settings s where s.k='onlsched'),'{}'::jsonb);
  if st then sc := case when app.onl_cfg()->>'on' = 'true' and coalesce((app.onl_cfg()->>'to')::date,app.qt_today()) >= app.qt_today() then
      jsonb_build_object('periods',sc->'periods','cells',coalesce((select jsonb_object_agg(k,x) from jsonb_each(coalesce(sc->'cells','{}'::jsonb)) e(k,x) where app.grade_in(u.grade,split_part(k,'|',1))),'{}'::jsonb)) else '{}'::jsonb end; end if;
  return jsonb_build_object('role',u.role,'ctl',ctl,'id',v,'name',u.name,'alias',(select name from app.qms_names where user_id=v),'now',to_char(now() at time zone 'Asia/Riyadh','YYYY-MM-DD"T"HH24:MI:SS'),
    'cfg',case when ctl then app.onl_cfg() else app.onl_cfg() - 'log' end,'sched',sc,
    'teachers',case when ctl then (select jsonb_agg(coalesce(n.name,t.name) order by t.name) from app.users t left join app.qms_names n on n.user_id=t.id where t.is_teacher and t.status='active') end,
    'list',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'grade',c.grade,'subject',c.subject,'course',c.course,'title',c.title,'day',c.day,'from',to_char(c.t_from,'HH24:MI'),'to',to_char(c.t_to,'HH24:MI'),'per',c.per,
        'platform',c.platform,'pname',c.pname,'note',c.note,'by',c.owner_name,'mine',c.owner = v,'stopped',c.stopped,'why',c.why)
        || case when st then '{}'::jsonb else jsonb_build_object('link',c.link,'pass',c.pass,'n',(select count(*) from app.online_joins j join app.users s on s.id=j.user_id where j.class_id=c.id and s.role='student'),
          'of',(select count(*) from app.users s where s.role='student' and s.status='active' and app.grade_in(s.grade,c.grade)),'open',exists(select 1 from app.online_joins j where j.class_id=c.id and j.user_id=c.owner)) end order by c.day,c.t_from,c.grade)
      from app.online_classes c where c.day between p_from and p_to and case when st then app.onl_active(c.day) and app.grade_in(u.grade,c.grade) else ctl or c.owner = v end),'[]'::jsonb));
end $f$;

create or replace function public.portal_onl_save(p_token uuid, p_id bigint, p_c jsonb, p_weeks int default 1) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text; nm text; ctl boolean; g text := trim(coalesce(p_c->>'grade','')); d date; f time; t time; pl text := p_c->>'platform'; ln text := trim(coalesce(p_c->>'link','')); o app.online_classes; i int; n int := 0; sk int := 0; x date; rl text;
begin v := app.uid(p_token); select role,name into rl,nm from app.users where id=v and status='active'; ctl := app.onl_ctl(v);
  if rl is null or rl not in ('admin','teacher') then raise exception 'not_allowed' using errcode='P0001'; end if;
  begin d := (p_c->>'day')::date; f := (p_c->>'from')::time; t := (p_c->>'to')::time; exception when others then raise exception 'bad_form' using errcode='P0001'; end;
  if d is null or f is null or t is null or t <= f or g = '' or length(g) > 60 or length(trim(coalesce(p_c->>'subject',''))) not between 1 and 120 or length(coalesce(p_c->>'title','')) > 200 or length(coalesce(p_c->>'note','')) > 1000 or length(coalesce(p_c->>'pass','')) > 120
    or length(coalesce(p_c->>'pname','')) > 60 or length(coalesce(p_c->>'course','')) > 60 or pl is null or pl not in ('teams','meet','zoom','other') or coalesce(p_weeks,1) not between 1 and 20 or coalesce(p_c->>'per','1') !~ '^[0-9]{1,2}$' then raise exception 'bad_form' using errcode='P0001'; end if;
  if not app.onl_ok(pl,ln) then raise exception 'bad_link' using errcode='P0001'; end if;
  if not ctl and not app.grade_ok(v,g) then raise exception 'bad_grade' using errcode='P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('online_classes'));
  if p_id is not null then
    select * into o from app.online_classes where id=p_id; if o.id is null or not (ctl or o.owner = v) then raise exception 'gone' using errcode='P0001'; end if;
    if d <> o.day and d < app.qt_today() then raise exception 'past' using errcode='P0001'; end if;
  elsif d < app.qt_today() or d > app.qt_today() + 200 then raise exception 'past' using errcode='P0001';
  elsif (select count(*) from app.online_classes where owner=v and day >= app.qt_today()) > 400 then raise exception 'too_many' using errcode='P0001'; end if;
  for i in 0..(case when p_id is null then coalesce(p_weeks,1) else 1 end)-1 loop x := d + 7*i;
    if i > 0 and exists(select 1 from app.qms_items where tool='holidays' and deleted_at is null and x::text between data->>'from' and data->>'to') then sk := sk+1; continue; end if;
    if exists(select 1 from app.online_classes c where c.day=x and not c.stopped and c.id is distinct from p_id and c.t_from < t and c.t_to > f and ((app.grade_in(c.grade,g) or app.grade_in(g,c.grade)) or c.owner = case when p_id is null then v else o.owner end)) then
      if i = 0 then raise exception 'clash' using errcode='P0001'; end if; sk := sk+1; continue; end if;
    if p_id is null then
      insert into app.online_classes(grade,subject,course,title,day,t_from,t_to,per,platform,pname,link,pass,note,owner,owner_name,upd_by)
      values (g,trim(p_c->>'subject'),nullif(p_c->>'course',''),trim(coalesce(p_c->>'title','')),x,f,t,(p_c->>'per')::int,pl,case when pl='other' then trim(coalesce(p_c->>'pname','')) else '' end,ln,trim(coalesce(p_c->>'pass','')),trim(coalesce(p_c->>'note','')),v,nm,nm);
    else update app.online_classes set grade=g,subject=trim(p_c->>'subject'),course=nullif(p_c->>'course',''),title=trim(coalesce(p_c->>'title','')),day=x,t_from=f,t_to=t,per=(p_c->>'per')::int,platform=pl,pname=case when pl='other' then trim(coalesce(p_c->>'pname','')) else '' end,
      link=ln,pass=trim(coalesce(p_c->>'pass','')),note=trim(coalesce(p_c->>'note','')),upd_by=nm,updated_at=now() where id=p_id; end if;
    n := n+1; end loop;
  return jsonb_build_object('n',n,'skipped',sk);
end $f$;

create or replace function public.portal_onl_del(p_token uuid, p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text := app.uid(p_token);
begin delete from app.online_classes where id=p_id and (app.onl_ctl(v) or (owner=v and exists(select 1 from app.users where id=v and role='teacher' and status='active')));
  if not found then raise exception 'gone' using errcode='P0001'; end if; return jsonb_build_object('ok',true); end $f$;

create or replace function public.portal_onl_stop(p_token uuid, p_id bigint, p_stop boolean, p_why text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text := app.uid(p_token);
begin if not app.onl_ctl(v) then raise exception 'not_allowed' using errcode='P0001'; end if; if length(coalesce(p_why,'')) > 300 then raise exception 'bad_form' using errcode='P0001'; end if;
  update app.online_classes set stopped=coalesce(p_stop,false), why=case when p_stop then trim(coalesce(p_why,'')) else '' end, upd_by=(select name from app.users where id=v), updated_at=now() where id=p_id;
  if not found then raise exception 'gone' using errcode='P0001'; end if; return jsonb_build_object('ok',true); end $f$;

-- the only way a student gets a link: own class, online school on, class running (from 15 minutes before)
create or replace function public.portal_onl_join(p_token uuid, p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text := app.uid(p_token); u app.users; c app.online_classes; n timestamp := now() at time zone 'Asia/Riyadh';
begin select * into u from app.users where id=v; select * into c from app.online_classes where id=p_id;
  if u.status <> 'active' or c.id is null or not (app.onl_ctl(v) or (u.role='teacher' and c.owner=v) or (u.role='student' and app.grade_in(u.grade,c.grade) and app.onl_active(c.day))) then raise exception 'gone' using errcode='P0001'; end if;
  if u.role = 'student' then if c.stopped then raise exception 'stopped' using errcode='P0001'; end if;
    if n < c.day + c.t_from - interval '15 minutes' then raise exception 'early' using errcode='P0001'; end if; if n > c.day + c.t_to then raise exception 'over' using errcode='P0001'; end if; end if;
  if n between c.day + c.t_from - interval '15 minutes' and c.day + c.t_to then insert into app.online_joins(class_id,user_id) values (p_id,v) on conflict do nothing; end if;
  return jsonb_build_object('link',c.link,'pass',c.pass); end $f$;

create or replace function public.portal_onl_people(p_token uuid, p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text := app.uid(p_token); c app.online_classes;
begin select * into c from app.online_classes where id=p_id; if c.id is null or not (app.onl_ctl(v) or (c.owner=v and app.grade_ok(v,c.grade))) then raise exception 'gone' using errcode='P0001'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('n',s.name,'at',to_char(j.at at time zone 'Asia/Riyadh','HH24:MI')) order by j.at nulls last,s.name) from app.users s left join app.online_joins j on j.user_id=s.id and j.class_id=p_id where s.role='student' and (s.status='active' and app.grade_in(s.grade,c.grade) or j.user_id is not null)),'[]'::jsonb); end $f$;

create or replace function public.portal_onl_switch(p_token uuid, p_on boolean, p_from date, p_to date, p_msg text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text := app.uid(p_token); nm text; c jsonb := app.onl_cfg(); l jsonb;
begin if not app.onl_ctl(v) then raise exception 'not_allowed' using errcode='P0001'; end if; select name into nm from app.users where id=v;
  if length(coalesce(p_msg,'')) > 500 or (p_on and (p_from is null or p_to < p_from or p_to < app.qt_today())) then raise exception 'bad_form' using errcode='P0001'; end if;
  l := coalesce(c->'log','[]'::jsonb); if jsonb_array_length(l) >= 30 then l := l - 0; end if;
  c := jsonb_build_object('on',coalesce(p_on,false),'from',p_from,'to',p_to,'msg',trim(coalesce(p_msg,'')),'log',l || jsonb_build_array(jsonb_build_object('at',now(),'by',nm,'on',coalesce(p_on,false),'from',p_from,'to',p_to)));
  insert into app.settings(k,v) values ('online',c) on conflict (k) do update set v=excluded.v; return c; end $f$;

create or replace function public.portal_onl_sched(p_token uuid, p_doc jsonb, p_at text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text := app.uid(p_token); o jsonb; d jsonb;
begin if not app.onl_ctl(v) then raise exception 'not_allowed' using errcode='P0001'; end if;
  if jsonb_typeof(p_doc->'periods') is distinct from 'array' or jsonb_typeof(p_doc->'cells') is distinct from 'object' or jsonb_array_length(p_doc->'periods') not between 1 and 12 or length(p_doc::text) > 400000
    or exists(select 1 from jsonb_array_elements(p_doc->'periods') p where coalesce(p->>0,'') !~ '^[0-2][0-9]:[0-5][0-9]$' or coalesce(p->>1,'') !~ '^[0-2][0-9]:[0-5][0-9]$' or p->>1 <= p->>0) then raise exception 'bad_form' using errcode='P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('onlsched')); select s.v into o from app.settings s where s.k='onlsched';
  if o is not null and o->>'at' is distinct from p_at then raise exception 'changed' using errcode='P0001'; end if;
  d := jsonb_build_object('periods',p_doc->'periods','cells',p_doc->'cells','at',clock_timestamp()::text,'by',(select name from app.users where id=v));
  insert into app.settings(k,v) values ('onlsched',d) on conflict (k) do update set v=excluded.v; return jsonb_build_object('at',d->>'at','by',d->>'by'); end $f$;
