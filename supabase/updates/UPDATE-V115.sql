-- Actualizare v115 peste v112/v113/v114/v114.1. Include corecțiile anterioare și biblioteca guest.
-- v114: one transactional update over an existing v112/v113 database.
begin;
do $$ begin
 if to_regprocedure('public.list_song_library_v46(uuid,uuid,text,text,text,text,integer,integer,text)') is null then
  raise exception 'Aplică UPDATE-V112 înainte de UPDATE-V114.';
 end if;
end $$;

-- Enforce the creator/admin rule on RPCs AND direct table updates. Item edits
-- still touch updated_at/revision and remain available to the planning team.
create or replace function public.guard_meeting_details_v114() returns trigger
language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and not public.is_admin() and (
   new.created_by is distinct from old.created_by or
   (row(new.title,new.meeting_type,new.meeting_date,new.notes,new.program_kind)
    is distinct from row(old.title,old.meeting_type,old.meeting_date,old.notes,old.program_kind)
    and (not public.can_edit_content() or old.created_by is distinct from auth.uid()))
 ) then raise exception 'Doar creatorul sau administratorul poate modifica detaliile întâlnirii.' using errcode='42501';end if;
 return new;
end $$;
revoke all on function public.guard_meeting_details_v114() from public,anon,authenticated;
drop trigger if exists guard_meeting_details_v114 on public.meetings;
create trigger guard_meeting_details_v114 before update on public.meetings for each row execute function public.guard_meeting_details_v114();

alter table public.songs add column if not exists content_revision_v114 bigint not null default 0;
create or replace function public.bump_song_content_v114() returns trigger
language plpgsql set search_path=public as $$ begin
 new.content_revision_v114:=old.content_revision_v114+1;return new;
end $$;
revoke all on function public.bump_song_content_v114() from public,anon,authenticated;
drop trigger if exists bump_song_content_v114 on public.songs;
create trigger bump_song_content_v114 before update on public.songs for each row execute function public.bump_song_content_v114();
create or replace function public.touch_song_sections_v114() returns trigger
language plpgsql security definer set search_path=public as $$ begin
 if tg_op<>'INSERT' then update public.songs set content_revision_v114=content_revision_v114+1 where id=old.song_id;end if;
 if tg_op='INSERT' or (tg_op='UPDATE' and new.song_id is distinct from old.song_id) then
  update public.songs set content_revision_v114=content_revision_v114+1 where id=new.song_id;
 end if;
 return null;
end $$;
revoke all on function public.touch_song_sections_v114() from public,anon,authenticated;
drop trigger if exists touch_song_sections_v114 on public.song_sections;
create trigger touch_song_sections_v114 after insert or update or delete on public.song_sections for each row execute function public.touch_song_sections_v114();

-- One snapshot for the editor and its concurrency token.
create or replace function public.get_song_edit_v114(p_song uuid) returns jsonb
language sql stable security invoker set search_path=public as $$
 select jsonb_build_object('song',to_jsonb(s),'sections',coalesce((select jsonb_agg(to_jsonb(x) order by x.position,x.id) from public.song_sections x where x.song_id=s.id),'[]'::jsonb))
 from public.songs s where s.id=p_song;
$$;
revoke all on function public.get_song_edit_v114(uuid) from public,anon;
grant execute on function public.get_song_edit_v114(uuid) to authenticated;

create or replace function public.save_song_lyrics_v114(p_song uuid,p_expected_revision bigint,p_title text,p_structure text,p_sections jsonb,p_status text default null)
returns bigint language plpgsql security invoker set search_path=public as $$
declare v_revision bigint; v_text text;
begin
 if not public.can_edit_content() then raise exception 'Acces interzis.' using errcode='42501';end if;
 select content_revision_v114 into v_revision from public.songs where id=p_song for update;
 if not found then raise exception 'Cântarea nu mai există.' using errcode='P0002';end if;
 if p_expected_revision is null or p_expected_revision<>v_revision then
  raise exception 'Cântarea a fost modificată între timp. Textul tău este păstrat; copiază-l și reîncarcă versiunea actuală înainte de salvare.' using errcode='40001';
 end if;
 if length(btrim(coalesce(p_title,''))) not between 1 and 300 or length(coalesce(p_structure,''))>5000
   or jsonb_typeof(p_sections) is distinct from 'array' then raise exception 'Versuri invalide.';end if;
 if jsonb_array_length(p_sections) not between 0 and 500 or octet_length(p_sections::text)>1048576 then raise exception 'Prea multe secțiuni sau prea mult text.';end if;
 if exists(select 1 from jsonb_array_elements(p_sections) x where
   x->>'section_type' is null or x->>'section_type' not in('verse','chorus','bridge','prechorus','ending','text') or
   length(btrim(coalesce(x->>'content',''))) not between 1 and 100000 or length(coalesce(x->>'section_label',''))>100
 ) then raise exception 'O secțiune are date invalide.';end if;
 if p_status is not null and p_status not in('pending','parsed','needs_review','approved','failed') then raise exception 'Status invalid.';end if;
 select string_agg(btrim(x->>'content'),E'\n\n' order by ord) into v_text from jsonb_array_elements(p_sections) with ordinality as a(x,ord);
 update public.songs set title=btrim(p_title),structure=nullif(btrim(p_structure),''),lyrics_text=v_text where id=p_song;
 delete from public.song_sections where song_id=p_song;
 insert into public.song_sections(song_id,section_type,section_label,position,content)
 select p_song,x->>'section_type',nullif(btrim(x->>'section_label'),''),ord::integer,btrim(x->>'content')
 from jsonb_array_elements(p_sections) with ordinality as a(x,ord);
 if p_status is not null then update public.song_files set import_status=p_status::public.import_status where song_id=p_song;end if;
 select content_revision_v114 into v_revision from public.songs where id=p_song;
 return v_revision;
end $$;
revoke all on function public.save_song_lyrics_v114(uuid,bigint,text,text,jsonb,text) from public,anon;
grant execute on function public.save_song_lyrics_v114(uuid,bigint,text,text,jsonb,text) to authenticated;

-- Cheap version: no lyric payload is materialized by polling.
create or replace function public.meeting_content_version_v114(p_meeting uuid) returns text
language sql stable security invoker set search_path=public as $$
 select md5(jsonb_build_array(m.program_revision,m.updated_at,
   (select coalesce(jsonb_agg(jsonb_build_array(mi.id,s.id,s.content_revision_v114) order by mi.id),'[]'::jsonb)
    from public.meeting_items mi left join public.songs s on s.id=mi.song_id where mi.meeting_id=m.id),
   (select coalesce(jsonb_agg(jsonb_build_array(ss.id,ss.song_number,sc.id,sc.name,sc.color,sc.opacity) order by ss.id),'[]'::jsonb)
    from public.song_sources ss join public.song_collections sc on sc.id=ss.collection_id where ss.song_id in(select song_id from public.meeting_items where meeting_id=m.id))
 )::text) from public.meetings m where m.id=p_meeting;
$$;
revoke all on function public.meeting_content_version_v114(uuid) from public,anon;
grant execute on function public.meeting_content_version_v114(uuid) to authenticated;

create or replace function public.public_program_version_v114(p_slug text) returns text
language sql stable security definer set search_path=public as $$
 select md5(public.meeting_content_version_v114(l.meeting_id)||l.id::text||coalesce(l.expires_at::text,'')||l.allow_contributions::text)
 from public.meeting_share_links l where l.public_slug=p_slug and l.is_active and (l.expires_at is null or l.expires_at>now());
$$;
revoke all on function public.public_program_version_v114(text) from public;
grant execute on function public.public_program_version_v114(text) to anon,authenticated;
create or replace function public.get_shared_program_v114(p_slug text) returns jsonb
language sql stable security definer set search_path=public as $$
 select case when d is null then null else d||jsonb_build_object('version_v114',public.public_program_version_v114(p_slug)) end
 from (select public.get_shared_meeting_v79(p_slug) as d) x;
$$;
revoke all on function public.get_shared_program_v114(text) from public;
grant execute on function public.get_shared_program_v114(text) to anon,authenticated;

-- Filter planned uses in SQL, avoiding the old 5,000-row cap.
create or replace function public.song_schedules_v114(p_songs uuid[]) returns jsonb
language sql stable security invoker set search_path=public as $$
 select coalesce(jsonb_agg(to_jsonb(q) order by q.meeting_date,q.id),'[]'::jsonb) from (
 select mi.song_id,mi.is_backup,m.id,m.title,m.meeting_date,m.program_kind
 from public.meeting_items mi join public.meetings m on m.id=mi.meeting_id
 where mi.song_id=any(p_songs) and cardinality(p_songs)<=2000 and not m.is_template and m.status<>'archived' and m.meeting_date>=now()-interval '2 hours'
 ) q;
$$;
revoke all on function public.song_schedules_v114(uuid[]) from public,anon;
grant execute on function public.song_schedules_v114(uuid[]) to authenticated;

-- Durable per-user budget, shared by every serverless instance. Cached public
-- YouTube search results are not exposed as direct tables through the Data API.
create table if not exists public.youtube_budget_v114(user_id uuid primary key references public.profiles(id) on delete cascade,window_start timestamptz not null default now(),attempts integer not null default 0);
create table if not exists public.youtube_cache_v114(query_key text primary key,payload jsonb not null,expires_at timestamptz not null);
alter table public.youtube_budget_v114 enable row level security;
alter table public.youtube_cache_v114 enable row level security;
revoke all on public.youtube_budget_v114,public.youtube_cache_v114 from public,anon,authenticated;
create or replace function public.get_youtube_cache_v114(p_query text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare v_count integer;v_start timestamptz;v_result jsonb;
begin
 if not public.can_edit_content() then raise exception 'Acces interzis.' using errcode='42501';end if;
 if length(p_query) not between 2 and 250 then raise exception 'Căutare invalidă.';end if;
 insert into public.youtube_budget_v114(user_id) values(auth.uid()) on conflict do nothing;
 select attempts,window_start into v_count,v_start from public.youtube_budget_v114 where user_id=auth.uid() for update;
 if v_start<now()-interval '1 minute' then v_count:=0;v_start:=now();end if;
 if v_count>=12 then raise exception 'Prea multe căutări YouTube. Reîncearcă peste un minut.' using errcode='P0429';end if;
 update public.youtube_budget_v114 set attempts=v_count+1,window_start=v_start where user_id=auth.uid();
 select payload into v_result from public.youtube_cache_v114 where query_key=p_query and expires_at>now();
 return v_result;
end $$;
revoke all on function public.get_youtube_cache_v114(text) from public,anon;
grant execute on function public.get_youtube_cache_v114(text) to authenticated;
create or replace function public.put_youtube_cache_v114(p_query text,p_payload jsonb) returns void
language plpgsql security definer set search_path=public as $$
begin
 if current_setting('request.jwt.claim.role',true) is distinct from 'service_role' and auth.role() is distinct from 'service_role' then raise exception 'Acces interzis.' using errcode='42501';end if;
 if length(p_query) not between 2 and 250 or octet_length(p_payload::text)>50000 then raise exception 'Rezultat invalid.';end if;
 delete from public.youtube_cache_v114 where expires_at<now();
 insert into public.youtube_cache_v114(query_key,payload,expires_at) values(p_query,p_payload,now()+interval '6 hours') on conflict(query_key) do update set payload=excluded.payload,expires_at=excluded.expires_at;
end $$;
revoke all on function public.put_youtube_cache_v114(text,jsonb) from public,anon,authenticated;
grant execute on function public.put_youtube_cache_v114(text,jsonb) to service_role;

create or replace function public.record_auth_failure_v48(p_event text,p_email text) returns boolean language plpgsql security definer set search_path=public as $$
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Acces interzis.' using errcode='42501';end if;
 if p_event not in('auth.failure','auth.denied','admin.create_failure','admin.password_reset_failure') then raise exception 'Eveniment invalid.';end if;
 insert into public.activity_log_v48(event_type,actor_email) values(p_event,left(p_email,320));return true;
end $$;

-- Counts in one request. Invoker security deliberately keeps existing RLS.
create or replace function public.dashboard_counts_v114() returns jsonb
language sql stable security invoker set search_path=public as $$
 select jsonb_build_object('songs',(select count(*) from public.songs where is_active),
 'meetings',(select count(*) from public.meetings where not is_template),
 'collections',(select count(*) from public.song_collections where is_active),
 'review',(select count(*) from public.song_files where import_status='needs_review'));
$$;
revoke all on function public.dashboard_counts_v114() from public,anon;
grant execute on function public.dashboard_counts_v114() to authenticated;

-- Compute global history only for the two sorts that actually depend on it;
-- ordinary sorts calculate usage for the resulting page instead.
do $migration$
declare v_definition text;v_before text;
begin
 select pg_get_functiondef('public.list_song_library_v46(uuid,uuid,text,text,text,text,integer,integer,text)'::regprocedure) into v_definition;
 if position('/* v114 paged usage */' in v_definition)=0 then
  v_before:=v_definition;
  v_definition:=replace(v_definition,'from public.song_performance_occurrences_v46 group by song_id',
   'from public.song_performance_occurrences_v46 where p_sort in (''most_sung'',''last_sung'') group by song_id');
  if v_before=v_definition then raise exception 'Definiția bibliotecii diferă de v112. Oprește actualizarea.';end if;
  v_definition:=replace(v_definition,'to_jsonb(p)-''source_number''-''search_priority'' || jsonb_build_object(',
   '/* v114 paged usage */ to_jsonb(p)-''source_number''-''search_priority'' || jsonb_build_object(
    ''times_sung'',case when p_sort in (''most_sung'',''last_sung'') then p.times_sung else (select count(*) from public.song_performance_occurrences_v46 u where u.song_id=p.id) end,
    ''last_used_at'',case when p_sort in (''most_sung'',''last_sung'') then p.last_used_at else (select max(meeting_date) from public.song_performance_occurrences_v46 u where u.song_id=p.id) end,');
  if position('/* v114 paged usage */' in v_definition)=0 then raise exception 'Nu s-a putut optimiza biblioteca.';end if;
  execute v_definition;
 end if;
end $migration$;
-- Revision is volatile concurrency metadata, not content to restore. Older
-- archives omit it; supply a value before jsonb_populate_record inserts rows.
do $migration$
declare v_definition text;
begin
 select pg_get_functiondef('public.restore_rows_v64(jsonb,boolean)'::regprocedure) into v_definition;
 if position('/* v114 restore revision */' in v_definition)=0 then
  v_definition:=replace(v_definition,'''updated_at'',''search_text'',''search_vector'',''program_revision''',
   '''updated_at'',''search_text'',''search_vector'',''program_revision'',''content_revision_v114''');
  v_definition:=replace(v_definition,'-- Ignore generated search values',
   '/* v114 restore revision */ if t=''songs'' and not(r ? ''content_revision_v114'') then r:=jsonb_set(r,''{content_revision_v114}'',to_jsonb(coalesce((oldrow->>''content_revision_v114'')::bigint,0)));end if;
   -- Ignore generated search values');
  if position('/* v114 restore revision */' in v_definition)=0 then raise exception 'Definiție de restaurare incompatibilă.';end if;
  execute v_definition;
 end if;
end $migration$;

create or replace function public.record_navigation_v114(p_path text,p_query text default null) returns boolean
language plpgsql security definer set search_path=public as $$
begin
 if public.current_user_role() is null then return false;end if;
 if exists(select 1 from public.activity_log_v48 where actor_id=auth.uid() and event_type='request.view' and path=left(p_path,500) and created_at>now()-interval '1 minute' and coalesce(details->>'query','')=coalesce(left(p_query,300),'')) then return true;end if;
 perform public.record_activity_v48('request.view',p_path,jsonb_build_object('query',p_query));return true;
end $$;
revoke all on function public.record_navigation_v114(text,text) from public,anon;
grant execute on function public.record_navigation_v114(text,text) to authenticated;
notify pgrst,'reload schema';
commit;

-- v114.1: fix the timestamp used by navigation audit deduplication.
begin;
create or replace function public.record_navigation_v114(p_path text,p_query text default null) returns boolean
language plpgsql security definer set search_path=public as $$
declare v_path text:=left(split_part(p_path,'?',1),500);v_query text:=left(p_query,300);
begin
 if public.current_user_role() is null then return false;end if;
 if exists(select 1 from public.activity_log_v48 where actor_id=auth.uid() and event_type='request.view' and path=v_path and occurred_at>now()-interval '1 minute' and coalesce(details->>'query','')=coalesce(v_query,'')) then return true;end if;
 perform public.record_activity_v48('request.view',v_path,jsonb_build_object('query',v_query));return true;
end $$;
revoke all on function public.record_navigation_v114(text,text) from public,anon;
grant execute on function public.record_navigation_v114(text,text) to authenticated;
notify pgrst,'reload schema';
commit;

-- v115: deliberately public read-only library, scoped to active songs and collections.
begin;
create or replace function public.guest_library_v115(p_query text default null,p_collection uuid default null,p_page integer default 1) returns jsonb
language sql stable security definer set search_path=public as $$
with terms as (
 select public.search_fold_v49(left(trim(coalesce(p_query,'')),160)) as q,
 public.song_number_fold_v57(left(trim(coalesce(p_query,'')),160)) as number
), eligible as materialized (
 select s.id,s.title,
 case when public.search_fold_v49(s.title)=t.q then 0 when exists(select 1 from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=s.id and c.is_active and (p_collection is null or c.id=p_collection) and t.q<>'' and public.song_number_fold_v57(ss.song_number)=t.number) then 0 else 1 end as rank
 from public.songs s cross join terms t where s.is_active
 and exists(select 1 from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=s.id and c.is_active and (p_collection is null or c.id=p_collection))
 and (t.q='' or position(t.q in public.search_fold_v49(s.title))>0 or position(t.q in public.search_fold_v49(coalesce(s.lyrics_text,'')))>0
 or exists(select 1 from public.song_sections section where section.song_id=s.id and position(t.q in public.search_fold_v49(section.content))>0)
 or exists(select 1 from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=s.id and c.is_active and (p_collection is null or c.id=p_collection) and (position(t.q in public.search_fold_v49(coalesce(ss.source_title,'')||' '||coalesce(ss.song_number,'')))>0 or (t.number<>'' and public.song_number_fold_v57(ss.song_number)=t.number))))
), paged as (
 select * from eligible order by rank,title,id limit 40 offset (greatest(1,least(coalesce(p_page,1),1000000))::bigint-1)*40
)
select jsonb_build_object('total',(select count(*) from eligible),'page',greatest(1,least(coalesce(p_page,1),1000000)),'page_size',40,
 'collections',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by name,id),'[]') from public.song_collections where is_active),
 'songs',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'sources',(select coalesce(jsonb_agg(jsonb_build_object('collection_id',c.id,'collection',c.name,'number',ss.song_number) order by c.name,ss.song_number,ss.id),'[]') from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=p.id and c.is_active)) order by p.rank,p.title,p.id),'[]') from paged p));
$$;
revoke all on function public.guest_library_v115(text,uuid,integer) from public;
grant execute on function public.guest_library_v115(text,uuid,integer) to anon,authenticated;

create or replace function public.guest_song_v115(p_song uuid) returns jsonb
language sql stable security definer set search_path=public as $$
select jsonb_build_object('id',s.id,'title',s.title,'lyrics',s.lyrics_text,
 'sections',(select coalesce(jsonb_agg(x.content order by x.position,x.id),'[]') from public.song_sections x where x.song_id=s.id),
 'sources',(select coalesce(jsonb_agg(jsonb_build_object('collection_id',c.id,'collection',c.name,'number',ss.song_number) order by c.name,ss.song_number,ss.id),'[]') from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=s.id and c.is_active))
from public.songs s where s.id=p_song and s.is_active and exists(select 1 from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=s.id and c.is_active);
$$;
revoke all on function public.guest_song_v115(uuid) from public;
grant execute on function public.guest_song_v115(uuid) to anon,authenticated;
notify pgrst,'reload schema';
commit;
