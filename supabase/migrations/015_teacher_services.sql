-- Teacher services: room bookings, student referrals and replies to class visit reports.
-- Off until the admin switches on the site setting 'qmsteach'. A teacher never reads app.qms_items directly:
-- these functions return only that teacher's own records, and booked times without the name of who booked.
create table if not exists app.qms_names(user_id text primary key references app.users(id) on delete cascade, name text not null unique);
alter table app.qms_names enable row level security;
revoke all on app.qms_names from public, anon, authenticated;

create or replace function app.qt_uid(p_token uuid) returns text language plpgsql security definer set search_path to '' as $f$
declare v text; u app.users;
begin v := app.uid(p_token); select * into u from app.users where id = v;
  if u.id is null or u.status <> 'active' or not (u.role = 'admin' or (u.role = 'teacher' and coalesce((select s.v->>'qmsteach' from app.settings s where s.k = 'site'),'') = 'true'))
    then raise exception 'not_allowed' using errcode = 'P0001'; end if;
  return v;
end $f$;
create or replace function app.qt_today() returns date language sql stable set search_path to '' as $f$ select (now() at time zone 'Asia/Riyadh')::date $f$;
revoke all on function app.qt_uid(uuid), app.qt_today() from public, anon, authenticated;

create or replace function public.portal_qt_start(p_token uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text; nm text; ln text; t text := app.qt_today()::text;
begin v := app.qt_uid(p_token); select name into nm from app.users where id = v; select name into ln from app.qms_names where user_id = v;
  return jsonb_build_object('name',coalesce(ln,nm),'linked',ln is not null,'today',t,
    'rooms',coalesce((select jsonb_agg(data->>'n' order by data->>'n') from app.qms_items where tool='rooms' and status<>'stopped' and deleted_at is null),'[]'::jsonb),
    'bells',coalesce((select jsonb_agg(jsonb_build_object('n',data->>'n','from',data->>'from','to',data->>'to') order by data->>'from') from app.qms_items where tool='bells' and deleted_at is null),'[]'::jsonb),
    'reasons',coalesce((select jsonb_agg(data->>'n' order by data->>'n') from app.qms_items where tool='refreasons' and deleted_at is null),'[]'::jsonb),
    'subjects',coalesce((select jsonb_agg(data->>'n' order by data->>'n') from app.qms_items where tool='subjects' and status<>'stopped' and deleted_at is null),'[]'::jsonb),
    'holidays',coalesce((select jsonb_agg(jsonb_build_object('n',data->>'n','from',data->>'from','to',data->>'to')) from app.qms_items where tool='holidays' and deleted_at is null),'[]'::jsonb),
    'students',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'n',u.name,'g',u.grade) order by u.grade,u.name) from app.users u where u.role='student' and u.status='active' and app.grade_ok(v,u.grade)),'[]'::jsonb),
    'busy',coalesce((select jsonb_agg(jsonb_build_object('date',data->>'date','room',data->>'room','per',data->>'per')) from app.qms_items where tool='bookings' and status<>'refused' and deleted_at is null and data->>'date' >= t),'[]'::jsonb),
    'bookings',coalesce((select jsonb_agg(jsonb_build_object('id',id,'date',data->>'date','room',data->>'room','per',data->>'per','grade',data->>'grade','why',data->>'why','s',status) order by data->>'date' desc,id desc)
      from app.qms_items where tool='bookings' and deleted_at is null and created_by = v),'[]'::jsonb),
    'referrals',coalesce((select jsonb_agg(jsonb_build_object('id',id,'date',data->>'date','stu',data->>'stu','grade',data->>'grade','to',data->>'to','why',data->>'why','did',data->>'did','s',status) order by id desc)
      from app.qms_items where tool='referrals' and deleted_at is null and created_by = v),'[]'::jsonb),
    'visits',coalesce((select jsonb_agg(jsonb_build_object('id',id,'date',data->>'date','tool',data->>'tool','type',data->>'type','by',data->>'by','grade',data->>'grade','subject',data->>'subject','good',data->>'good','better',data->>'better','m',data->'_m','max',data->'_max','read',data->>'read','reply',data->>'reply') order by data->>'date' desc,id desc)
      from app.qms_items where tool='visits' and status='sent' and deleted_at is null and ln is not null and data->>'emp' = ln),'[]'::jsonb));
end $f$;

create or replace function public.portal_qt_book(p_token uuid, p_date date, p_room text, p_per text, p_grade text, p_subject text, p_why text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text; nm text; i bigint;
begin v := app.qt_uid(p_token); select coalesce(n.name,u.name) into nm from app.users u left join app.qms_names n on n.user_id = u.id where u.id = v;
  if p_date is null or p_room is null or p_per is null or length(coalesce(p_grade,'')) > 60 or length(coalesce(p_subject,'')) > 200 or length(coalesce(p_why,'')) > 2000 then raise exception 'bad_form' using errcode = 'P0001'; end if;
  if p_date < app.qt_today() or p_date > app.qt_today() + 90 then raise exception 'bad_date' using errcode = 'P0001'; end if;
  if extract(dow from p_date) in (5,6) or exists(select 1 from app.qms_items where tool='holidays' and deleted_at is null and p_date::text between data->>'from' and data->>'to') then raise exception 'day_off' using errcode = 'P0001'; end if;
  if not exists(select 1 from app.qms_items where tool='rooms' and status<>'stopped' and deleted_at is null and data->>'n' = p_room) or not exists(select 1 from app.qms_items where tool='bells' and deleted_at is null and data->>'n' = p_per) then raise exception 'bad_form' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('qms_bookings'));
  if exists(select 1 from app.qms_items where tool='bookings' and status<>'refused' and deleted_at is null and data->>'date' = p_date::text and data->>'room' = p_room and data->>'per' = p_per) then raise exception 'taken' using errcode = 'P0001'; end if;
  if (select count(*) from app.qms_items where tool='bookings' and deleted_at is null and created_by = v and status='waiting' and data->>'date' >= app.qt_today()::text) >= 30 then raise exception 'too_many' using errcode = 'P0001'; end if;
  insert into app.qms_items(tool,data,status,log,created_by) values ('bookings',jsonb_strip_nulls(jsonb_build_object('date',p_date::text,'room',p_room,'per',p_per,'emp',nm,'grade',nullif(trim(p_grade),''),'subject',nullif(trim(p_subject),''),'why',nullif(trim(p_why),''))),
    'waiting',jsonb_build_array(jsonb_build_object('at',now(),'by',nm,'s','waiting')),v) returning id into i;
  return jsonb_build_object('id',i);
end $f$;

create or replace function public.portal_qt_refer(p_token uuid, p_student text, p_to text, p_why text, p_did text, p_subject text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text; nm text; s app.users; i bigint;
begin v := app.qt_uid(p_token); select coalesce(n.name,u.name) into nm from app.users u left join app.qms_names n on n.user_id = u.id where u.id = v;
  select * into s from app.users where id = p_student and role = 'student' and status = 'active';
  if s.id is null or not app.grade_ok(v,s.grade) then raise exception 'bad_student' using errcode = 'P0001'; end if;
  if coalesce(p_to,'') not in ('Supervisor','Counsellor') or length(trim(coalesce(p_why,''))) not between 2 and 400 or length(coalesce(p_did,'')) > 4000 or length(coalesce(p_subject,'')) > 200 then raise exception 'bad_form' using errcode = 'P0001'; end if;
  if (select count(*) from app.qms_items where tool='referrals' and created_by = v and created_at > now() - interval '1 day') >= 40 then raise exception 'too_many' using errcode = 'P0001'; end if;
  insert into app.qms_items(tool,data,status,log,created_by) values ('referrals',jsonb_strip_nulls(jsonb_build_object('date',app.qt_today()::text,'stu',s.name,'grade',s.grade,'subject',nullif(trim(p_subject),''),'from',nm,'to',p_to,'why',trim(p_why),'did',nullif(trim(p_did),''))),
    'open',jsonb_build_array(jsonb_build_object('at',now(),'by',nm,'s','open')),v) returning id into i;
  return jsonb_build_object('id',i);
end $f$;

-- a teacher can take back their own booking before its day has passed, or a referral nobody has started on
create or replace function public.portal_qt_cancel(p_token uuid, p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text;
begin v := app.qt_uid(p_token);
  update app.qms_items set deleted_at = now(), updated_at = clock_timestamp() where id = p_id and created_by = v and deleted_at is null
    and ((tool='bookings' and data->>'date' >= app.qt_today()::text) or (tool='referrals' and status='open'));
  if not found then raise exception 'gone' using errcode = 'P0001'; end if;
  return jsonb_build_object('ok',true);
end $f$;

create or replace function public.portal_qt_reply(p_token uuid, p_id bigint, p_reply text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v text; ln text;
begin v := app.qt_uid(p_token); select name into ln from app.qms_names where user_id = v;
  if length(coalesce(p_reply,'')) > 4000 then raise exception 'bad_form' using errcode = 'P0001'; end if;
  update app.qms_items set data = data || jsonb_build_object('read',coalesce(nullif(data->>'read',''),app.qt_today()::text)) || case when trim(coalesce(p_reply,'')) = '' then '{}'::jsonb else jsonb_build_object('reply',trim(p_reply)) end,
    updated_at = clock_timestamp(), log = (case when jsonb_array_length(log) >= 30 then log - 0 else log end) || jsonb_build_array(jsonb_build_object('at',now(),'by',ln,'s',status))
    where id = p_id and tool = 'visits' and status = 'sent' and deleted_at is null and ln is not null and data->>'emp' = ln;
  if not found then raise exception 'gone' using errcode = 'P0001'; end if;
  return jsonb_build_object('ok',true);
end $f$;

-- admin: which staff name belongs to each teacher account, and what is waiting
create or replace function public.portal_qt_admin(p_token uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin perform app.admin(p_token);
  return jsonb_build_object(
    'teachers',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'n',u.name,'ln',n.name,'cls',to_jsonb(u.classes)) order by u.name) from app.users u left join app.qms_names n on n.user_id = u.id where u.role='teacher' and u.status='active'),'[]'::jsonb),
    'names',coalesce((select jsonb_agg(x order by x) from (select distinct trim(x) x from (select coalesce(nullif(name_ar,''),name) x from app.staff union select data->>'emp' from app.qms_items where tool='visits' and deleted_at is null) a where trim(coalesce(x,'')) <> '') b),'[]'::jsonb),
    'rooms',(select count(*) from app.qms_items where tool='rooms' and status<>'stopped' and deleted_at is null),
    'bookings',(select count(*) from app.qms_items where tool='bookings' and status='waiting' and deleted_at is null and data->>'date' >= app.qt_today()::text),
    'referrals',(select count(*) from app.qms_items where tool='referrals' and status='open' and deleted_at is null),
    'visits',(select count(*) from app.qms_items where tool='visits' and status='sent' and deleted_at is null and coalesce(data->>'read','') = ''));
end $f$;

create or replace function public.portal_qt_link(p_token uuid, p_user text, p_name text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare x text := trim(coalesce(p_name,''));
begin perform app.admin(p_token);
  if not exists(select 1 from app.users where id = p_user and role = 'teacher') or length(x) > 200 then raise exception 'bad_form' using errcode = 'P0001'; end if;
  if x = '' then delete from app.qms_names where user_id = p_user; return jsonb_build_object('ok',true); end if;
  if exists(select 1 from app.qms_names where name = x and user_id <> p_user) then raise exception 'name_used' using errcode = 'P0001'; end if;
  insert into app.qms_names(user_id,name) values (p_user,x) on conflict (user_id) do update set name = excluded.name;
  return jsonb_build_object('ok',true);
end $f$;
