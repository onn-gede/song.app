-- Actualizare SongApp existent. Pastreaza ID-urile, programele si istoricul.
begin;
alter table public.song_sources add column if not exists notebook_number integer check(notebook_number between 1 and 9999);
create or replace function public.is_choir_collection_v120(p_collection uuid) returns boolean language sql stable security invoker set search_path=public as $$
 select coalesce((select upper(short_code)='COR' or public.search_fold_v49(name)='cor' or public.search_fold_v49(name) like 'cor %' from public.song_collections where id=p_collection),false);
$$;
revoke all on function public.is_choir_collection_v120(uuid) from public,anon;
grant execute on function public.is_choir_collection_v120(uuid) to authenticated;
-- Keep the existing uniqueness rule, now scoped to the notebook as well. Existing sources remain unassigned.
do $$ declare c record; begin
 for c in select conname from pg_constraint where conrelid='public.song_sources'::regclass and contype='u' and pg_get_constraintdef(oid)='UNIQUE (collection_id, song_number, source_title)' loop
  execute format('alter table public.song_sources drop constraint %I',c.conname);
 end loop;
end $$;
create unique index if not exists song_sources_notebook_title_v120 on public.song_sources(collection_id,coalesce(notebook_number,0),song_number,source_title);
create index if not exists song_sources_notebook_v120 on public.song_sources(collection_id,notebook_number,song_number);

create or replace function public.assign_song_source_number_v47() returns trigger language plpgsql security definer set search_path=public as $$
declare v_number text;v_next numeric;v_context jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.collection_id::text,47));
 v_context:=coalesce(nullif(current_setting('songapp.notebooks_v120',true),'')::jsonb,'{}'::jsonb);
 if new.notebook_number is null and v_context ? new.collection_id::text then new.notebook_number:=(v_context->>new.collection_id::text)::integer;end if;
 if new.notebook_number is not null and (not public.is_choir_collection_v120(new.collection_id) or new.notebook_number not between 1 and 9999) then raise exception 'Caiet invalid. Caietele sunt disponibile pentru colecția Cor.';end if;
 if nullif(trim(new.song_number),'') is null then
  if new.notebook_number is null then
   select r.number into v_number from public.reusable_song_numbers_v78 r where r.collection_id=new.collection_id and not exists(select 1 from public.song_sources s where s.collection_id=r.collection_id and s.notebook_number is null and public.song_number_fold_v57(s.song_number)=public.song_number_fold_v57(r.number) and s.id is distinct from new.id) order by length(r.number),r.number limit 1;
  end if;
  if v_number is null then select coalesce(max(substring(song_number from '^[0-9]+')::numeric),0)+1 into v_next from public.song_sources where collection_id=new.collection_id and notebook_number is not distinct from new.notebook_number and id is distinct from new.id;v_number:=v_next::text;end if;
  new.song_number:=v_number;
 end if;
 if new.notebook_number is not null and exists(select 1 from public.song_sources s where s.collection_id=new.collection_id and s.notebook_number=new.notebook_number and s.id is distinct from new.id and public.song_number_fold_v57(s.song_number)=public.song_number_fold_v57(new.song_number)) then raise exception 'Numărul este deja folosit în acest caiet.' using errcode='23505';end if;
 return new;
end $$;
drop trigger if exists song_sources_number_v47 on public.song_sources;
create trigger song_sources_number_v47 before insert or update of song_number,collection_id,notebook_number on public.song_sources for each row execute function public.assign_song_source_number_v47();
create or replace function public.release_song_number_v78() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if old.notebook_number is null and (tg_op='DELETE' or old.collection_id is distinct from new.collection_id or old.song_number is distinct from new.song_number or old.notebook_number is distinct from new.notebook_number) then
  if nullif(trim(old.song_number),'') is not null and exists(select 1 from public.song_collections where id=old.collection_id) then insert into public.reusable_song_numbers_v78 values(old.collection_id,old.song_number) on conflict do nothing;end if;
 end if;
 return null;
end $$;
drop trigger if exists release_song_number_v78 on public.song_sources;
create trigger release_song_number_v78 after delete or update of collection_id,song_number,notebook_number on public.song_sources for each row execute function public.release_song_number_v78();

create or replace function public.import_song_notebook_v120(p_data jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare v_collection uuid:=(p_data->>'p_collection_id')::uuid;v_book integer:=nullif(p_data->>'notebook_number','')::integer;v_song uuid;v_previous text;
begin
 if not public.can_edit_content() then raise exception 'Acces interzis.' using errcode='42501';end if;
 if public.is_choir_collection_v120(v_collection) and v_book is null then raise exception 'Alege caietul pentru colecția Cor.';end if;
 if not public.is_choir_collection_v120(v_collection) and v_book is not null then raise exception 'Caietul poate fi ales doar pentru Cor.';end if;
 if v_book is not null and v_book not between 1 and 9999 then raise exception 'Numărul caietului trebuie să fie între 1 și 9999.';end if;
 v_previous:=current_setting('songapp.notebooks_v120',true);
 perform set_config('songapp.notebooks_v120',case when v_book is null then '{}' else jsonb_build_object(v_collection::text,v_book)::text end,true);
 if nullif(trim(p_data->>'p_lyrics_text'),'') is null then
  v_song:=public.create_title_only_song_v79(v_collection,p_data->>'p_title',p_data->>'p_song_number',p_data->>'p_default_key',nullif(p_data->>'p_bpm','')::integer,p_data->>'p_structure',p_data->>'p_notes');
 else
  v_song:=public.import_song_with_sections(v_collection,p_data->>'p_title',p_data->>'p_song_number',p_data->>'p_lyrics_text',p_data->'p_sections',p_data->>'p_file_name',p_data->>'p_file_type',p_data->>'p_parser_notes',p_data->>'p_default_key',nullif(p_data->>'p_bpm','')::integer,p_data->>'p_structure',p_data->>'p_notes',p_data->>'p_storage_path');
 end if;
 perform set_config('songapp.notebooks_v120',coalesce(v_previous,''),true);
 return v_song;
end $$;

create or replace function public.import_link_notebooks_v120(p_data jsonb,p_notebooks jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare v_collections uuid[];c uuid;v_book integer;v_result jsonb;v_song uuid;v_extra integer:=0;v_previous text;
begin
 if not public.can_edit_content() then raise exception 'Acces interzis.' using errcode='42501';end if;
 if jsonb_typeof(p_notebooks) is distinct from 'object' then raise exception 'Caiete invalide.';end if;
 select array_agg(value::uuid) into v_collections from jsonb_array_elements_text(p_data->'p_collection_ids');
 if coalesce(cardinality(v_collections),0) not between 1 and 20 then raise exception 'Alege între 1 și 20 de colecții.';end if;
 if exists(select 1 from jsonb_object_keys(p_notebooks) k where k<>all(select x::text from unnest(v_collections) x)) then raise exception 'Caiet asociat unei colecții neselectate.';end if;
 foreach c in array v_collections loop
  v_book:=nullif(p_notebooks->>c::text,'')::integer;
  if public.is_choir_collection_v120(c) and v_book is null then raise exception 'Alege caietul pentru Cor.';end if;
  if v_book is not null and (not public.is_choir_collection_v120(c) or v_book not between 1 and 9999) then raise exception 'Caiet invalid.';end if;
 end loop;
 v_previous:=current_setting('songapp.notebooks_v120',true);
 perform set_config('songapp.notebooks_v120',p_notebooks::text,true);
 v_result:=public.import_reviewed_song_link(p_data->>'p_source_key',p_data->>'p_url',p_data->>'p_title',p_data->>'p_lyrics',p_data->'p_sections',v_collections,nullif(p_data->>'p_existing_song_id','')::uuid,p_data->>'p_notes',p_data->>'p_structure',p_data->>'p_song_number');
 v_song:=(v_result->>'songId')::uuid;
 foreach c in array v_collections loop
  v_book:=nullif(p_notebooks->>c::text,'')::integer;
  if v_book is not null and not exists(select 1 from public.song_sources where song_id=v_song and collection_id=c and notebook_number=v_book) then
   insert into public.song_sources(song_id,collection_id,song_number,source_title,notebook_number) values(v_song,c,nullif(trim(p_data->>'p_song_number'),''),(select title from public.songs where id=v_song),v_book);v_extra:=v_extra+1;
  end if;
 end loop;
 perform set_config('songapp.notebooks_v120',coalesce(v_previous,''),true);
 return jsonb_set(v_result,'{collectionsAdded}',to_jsonb((v_result->>'collectionsAdded')::integer+v_extra));
end $$;

create or replace function public.edit_song_source_notebook_v120(p_song uuid,p_source uuid,p_collection uuid,p_number text,p_notebook integer default null) returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.can_edit_content() then raise exception 'Acces interzis.' using errcode='42501';end if;
 if length(coalesce(p_number,''))>60 or not exists(select 1 from public.song_collections where id=p_collection and is_active) then raise exception 'Colecție sau număr invalid.';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_collection::text,47));
 if exists(select 1 from public.song_sources where collection_id=p_collection and notebook_number is not distinct from p_notebook and id<>p_source and nullif(trim(p_number),'') is not null and public.song_number_fold_v57(song_number)=public.song_number_fold_v57(p_number)) then raise exception 'Numărul este deja folosit în această colecție/caiet.';end if;
 update public.song_sources set collection_id=p_collection,song_number=nullif(trim(p_number),''),notebook_number=p_notebook where id=p_source and song_id=p_song;
 if not found then raise exception 'Apartenența la colecție nu mai există.';end if;
 update public.meetings set updated_at=now() where id in(select meeting_id from public.meeting_items where song_id=p_song);
end $$;
create or replace function public.notebook_options_v120() returns jsonb language sql stable security invoker set search_path=public as $$
 select coalesce(jsonb_object_agg(collection_id,books),'{}') from(select collection_id,jsonb_agg(notebook_number order by notebook_number) books from(select distinct collection_id,notebook_number from public.song_sources where notebook_number is not null) a group by collection_id) b;
$$;
revoke all on function public.import_song_notebook_v120(jsonb),public.import_link_notebooks_v120(jsonb,jsonb),public.edit_song_source_notebook_v120(uuid,uuid,uuid,text,integer),public.notebook_options_v120() from public,anon;
grant execute on function public.import_song_notebook_v120(jsonb),public.import_link_notebooks_v120(jsonb,jsonb),public.edit_song_source_notebook_v120(uuid,uuid,uuid,text,integer),public.notebook_options_v120() to authenticated;

create or replace function public.song_sources_v52(p_song_id uuid) returns jsonb language sql stable security invoker set search_path=public as $$
 select coalesce(jsonb_agg(jsonb_build_object('source_id',ss.id,'collection_id',c.id,'name',c.name,'short_code',c.short_code,'color',c.color,'opacity',c.opacity,'notebook_number',ss.notebook_number,'number',ss.song_number,'is_active',c.is_active) order by c.is_active desc,c.name,ss.song_number,ss.id),'[]'::jsonb)
 from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=p_song_id;
$$;

create or replace function public.list_song_library_v46(
  p_collection uuid default null, p_category uuid default null, p_number text default null,
  p_status text default null, p_key text default null, p_sort text default 'title_asc',
  p_page integer default 1, p_page_size integer default 50, p_query text default null
) returns jsonb language sql stable security invoker set search_path = public as $$
with search_terms as materialized (
  select
    query_term,
    public.song_number_fold_v57(query_term) as query_number,
    '%' || query_escaped || '%' as query_pattern,
    query_escaped || '%' as query_prefix,
    number_term,
    '%' || number_escaped || '%' as number_pattern
  from (
    select
      query_term,
      replace(replace(replace(query_term,E'\\',E'\\\\'),'%',E'\\%'),'_',E'\\_') as query_escaped,
      number_term,
      replace(replace(replace(number_term,E'\\',E'\\\\'),'%',E'\\%'),'_',E'\\_') as number_escaped
    from (
      select
        public.search_fold_v49(left(trim(coalesce(p_query,'')),160)) as query_term,
        public.search_fold_v49(left(trim(coalesce(p_number,'')),160)) as number_term
    ) normalized
  ) escaped
), usage as materialized (
  select song_id,count(*) as times_sung,max(meeting_date) as last_used_at
  from public.song_performance_occurrences_v46 group by song_id
), filtered as materialized (
  select
    s.id,s.title,s.default_key,s.bpm,s.structure,s.created_at,
    coalesce(u.times_sung,0) as times_sung,u.last_used_at,
    (select min(nullif(regexp_replace(src.song_number,'[^0-9]','','g'),'')::numeric)
       from public.song_sources src where src.song_id=s.id
       and (p_collection is null or src.collection_id=p_collection)) as source_number,
    case
      when i.query_term='' then 99
      when exists(
        select 1 from public.song_sources exact_number
        where exact_number.song_id=s.id
          and public.song_number_fold_v57(exact_number.song_number)=i.query_number
      ) then 0
      when public.search_fold_v49(trim(s.title))=i.query_term then 1
      when public.search_fold_v49(s.title) like i.query_prefix escape E'\\' then 2
      when exists(
        select 1 from public.song_sources exact_source
        where exact_source.song_id=s.id
          and public.search_fold_v49(trim(coalesce(exact_source.source_title,'')))=i.query_term
      ) then 3
      when public.search_fold_v49(s.title) like i.query_pattern escape E'\\' then 4
      when exists(
        select 1 from public.song_sources partial_source
        where partial_source.song_id=s.id and (
          public.search_fold_v49(coalesce(partial_source.song_number,'')) like i.query_pattern escape E'\\'
          or public.search_fold_v49(coalesce(partial_source.source_title,'')) like i.query_pattern escape E'\\'
        )
      ) then 5
      else 6
    end as search_priority
  from public.songs s
  left join usage u on u.song_id=s.id
  cross join search_terms i
  where s.is_active
    and (p_sort not in ('most_sung','last_sung') or coalesce(u.times_sung,0)>0)
    and (
      i.query_term=''
      or public.search_fold_v49(s.title) like i.query_pattern escape E'\\'
      or coalesce(s.search_text,'') like i.query_pattern escape E'\\'
      or s.search_vector @@ plainto_tsquery('simple',i.query_term)
      or exists(
        select 1 from public.song_sources ss where ss.song_id=s.id and (
          public.song_number_fold_v57(ss.song_number)=i.query_number
          or public.search_fold_v49(coalesce(ss.song_number,'')) like i.query_pattern escape E'\\'
          or public.search_fold_v49(coalesce(ss.source_title,'')) like i.query_pattern escape E'\\'
        )
      )
    )
    and (p_key is null or s.default_key=p_key)
    and (p_collection is null or exists(
      select 1 from public.song_sources src where src.song_id=s.id and src.collection_id=p_collection
    ))
    and (p_category is null or exists(
      select 1 from public.song_categories c where c.song_id=s.id and c.category_id=p_category
    ))
    and (
      i.number_term=''
      or exists(
        select 1 from public.song_sources number_source where number_source.song_id=s.id and (
          public.song_number_fold_v57(number_source.song_number)=public.song_number_fold_v57(i.number_term)
          or public.search_fold_v49(coalesce(number_source.song_number,'')) like i.number_pattern escape E'\\'
          or public.search_fold_v49(coalesce(number_source.source_title,'')) like i.number_pattern escape E'\\'
        )
      )
    )
    and (p_status is null or exists(
      select 1 from public.song_files f where f.song_id=s.id and f.import_status::text=p_status
    ))
), paged as (
  select * from filtered
  order by
    search_priority,
    case when p_sort='most_sung' then times_sung end desc nulls last,
    case when p_sort in ('most_sung','last_sung') then last_used_at end desc nulls last,
    case when p_sort='created_desc' then created_at end desc,
    case when p_sort='source_number_asc' then source_number end asc nulls last,
    case when p_sort='source_number_desc' then source_number end desc nulls last,
    case when p_sort='title_desc' then title end desc,
    case when p_sort<>'title_desc' then title end asc,
    id
  limit least(greatest(coalesce(p_page_size,50),1),2000)
  offset (greatest(coalesce(p_page,1),1)::bigint-1)*least(greatest(coalesce(p_page_size,50),1),2000)
)
select jsonb_build_object(
  'total',(select count(*) from filtered),
  'keys',(select coalesce(jsonb_agg(k.default_key order by k.default_key),'[]'::jsonb) from (
    select distinct default_key from public.songs where is_active and default_key is not null
  ) k),
  'songs',coalesce((select jsonb_agg(
    to_jsonb(p)-'source_number'-'search_priority' || jsonb_build_object(
      'song_sources',(select coalesce(jsonb_agg(jsonb_build_object(
        'source_id',ss.id,'notebook_number',ss.notebook_number,'song_number',ss.song_number,'source_title',ss.source_title,
        'song_collections',jsonb_build_object('id',sc.id,'name',sc.name,'short_code',sc.short_code)
      ) order by sc.name,ss.song_number,ss.id),'[]'::jsonb)
        from public.song_sources ss
        left join public.song_collections sc on sc.id=ss.collection_id
        where ss.song_id=p.id),
      'song_categories',(select coalesce(jsonb_agg(jsonb_build_object(
        'categories',jsonb_build_object('id',c.id,'name',c.name,'slug',c.slug)
      ) order by c.name),'[]'::jsonb)
        from public.song_categories x join public.categories c on c.id=x.category_id
        where x.song_id=p.id),
      'song_files',(select coalesce(jsonb_agg(jsonb_build_object(
        'import_status',sf.import_status
      ) order by sf.created_at,sf.id),'[]'::jsonb)
        from public.song_files sf where sf.song_id=p.id)
    )
  ) from paged p),'[]'::jsonb)
);
$$;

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
 'songs',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'sources',(select coalesce(jsonb_agg(jsonb_build_object('collection_id',c.id,'collection',c.name,'notebook_number',ss.notebook_number,'number',ss.song_number) order by c.name,ss.song_number,ss.id),'[]') from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=p.id and c.is_active)) order by p.rank,p.title,p.id),'[]') from paged p));
$$;

create or replace function public.guest_song_v115(p_song uuid) returns jsonb
language sql stable security definer set search_path=public as $$
select jsonb_build_object('id',s.id,'title',s.title,'lyrics',s.lyrics_text,
 'sections',(select coalesce(jsonb_agg(x.content order by x.position,x.id),'[]') from public.song_sections x where x.song_id=s.id),
 'sources',(select coalesce(jsonb_agg(jsonb_build_object('collection_id',c.id,'collection',c.name,'notebook_number',ss.notebook_number,'number',ss.song_number) order by c.name,ss.song_number,ss.id),'[]') from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=s.id and c.is_active))
from public.songs s where s.id=p_song and s.is_active and exists(select 1 from public.song_sources ss join public.song_collections c on c.id=ss.collection_id where ss.song_id=s.id and c.is_active);
$$;

create or replace function public.overwrite_song_with_sections_notebook_v120(
  p_song_id uuid,
  p_collection_id uuid,
  p_title text,
  p_song_number text,
  p_lyrics_text text,
  p_sections jsonb,
  p_file_name text,
  p_file_type text,
  p_parser_notes text,
  p_default_key text default null,
  p_bpm integer default null,
  p_structure text default null,
  p_notes text default null,
  p_storage_path text default null,
  p_notebook integer default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_file_id uuid;
  v_source_id uuid;
  v_source_title text;
  v_file_type public.collection_source_type;
begin
  if not public.can_edit_content() then
    raise exception 'Nu ai permisiuni pentru suprascriere import.' using errcode = '42501';
  end if;

  if p_song_id is null then
    raise exception 'Lipsește cântarea țintă pentru suprascriere.';
  end if;

  if nullif(trim(coalesce(p_title, '')), '') is null then
    raise exception 'Titlul cântării este obligatoriu.';
  end if;

  if nullif(trim(coalesce(p_lyrics_text, '')), '') is null then
    raise exception 'Versurile cântării sunt obligatorii.';
  end if;

  if p_bpm is not null and (p_bpm < 30 or p_bpm > 260) then
    raise exception 'BPM trebuie să fie între 30 și 260.';
  end if;

  if public.is_choir_collection_v120(p_collection_id) and (p_notebook is null or not exists(select 1 from public.song_sources where song_id=p_song_id and collection_id=p_collection_id and notebook_number=p_notebook)) then raise exception 'Suprascrierea trebuie să vizeze o cântare din caietul ales.';end if;
  v_source_title := trim(p_title);

  begin
    v_file_type := coalesce(nullif(p_file_type, ''), 'other')::public.collection_source_type;
  exception when others then
    v_file_type := 'other'::public.collection_source_type;
  end;

  update public.songs
  set title = v_source_title,
      lyrics_text = p_lyrics_text,
      default_key = p_default_key,
      bpm = p_bpm,
      structure = p_structure,
      notes = p_notes,
      is_active = true
  where id = p_song_id;

  if not found then
    raise exception 'Cântarea țintă nu există.';
  end if;

  delete from public.song_sections where song_id = p_song_id;

  if coalesce(jsonb_array_length(coalesce(p_sections, '[]'::jsonb)), 0) > 0 then
    insert into public.song_sections (song_id, section_type, section_label, position, content)
    select
      p_song_id,
      coalesce(nullif(section_item->>'section_type', ''), 'verse'),
      nullif(section_item->>'section_label', ''),
      coalesce((section_item->>'position')::integer, row_number() over ())::integer,
      section_item->>'content'
    from jsonb_array_elements(p_sections) section_item
    where nullif(trim(coalesce(section_item->>'content', '')), '') is not null;
  end if;

  if not exists (select 1 from public.song_sections where song_id = p_song_id) then
    insert into public.song_sections (song_id, section_type, section_label, position, content)
    values (p_song_id, 'verse', 'Strofa 1', 1, p_lyrics_text);
  end if;

  insert into public.song_files (collection_id, song_id, file_name, file_type, storage_path, import_status, parsed_text, parser_notes)
  values (p_collection_id, p_song_id, coalesce(nullif(p_file_name, ''), v_source_title || '.txt'), v_file_type, p_storage_path, 'needs_review', p_lyrics_text, p_parser_notes)
  returning id into v_file_id;

  select id into v_source_id
  from public.song_sources
  where collection_id = p_collection_id and song_id=p_song_id and notebook_number is not distinct from p_notebook
    and source_title = v_source_title
    and (song_number is not distinct from nullif(p_song_number, ''))
  limit 1;

  if v_source_id is not null then
    update public.song_sources
    set song_id = p_song_id,
        source_file_id = v_file_id
    where id = v_source_id;

    -- Other memberships can be selected in historical programs; retain their IDs.
  else
    select id into v_source_id
    from public.song_sources
    where song_id = p_song_id
      and collection_id = p_collection_id and notebook_number is not distinct from p_notebook
    limit 1;

    if v_source_id is not null then
      update public.song_sources
      set song_number = nullif(p_song_number, ''),
          source_title = v_source_title,
          source_file_id = v_file_id
      where id = v_source_id;
    else
      insert into public.song_sources (song_id, collection_id, song_number, source_title, source_file_id, notebook_number)
      values (p_song_id, p_collection_id, nullif(p_song_number, ''), v_source_title, v_file_id, p_notebook);
    end if;
  end if;

  return p_song_id;
end;
$$;
revoke all on function public.overwrite_song_with_sections_notebook_v120(uuid,uuid,text,text,text,jsonb,text,text,text,text,integer,text,text,text,integer) from public,anon;
grant execute on function public.overwrite_song_with_sections_notebook_v120(uuid,uuid,text,text,text,jsonb,text,text,text,text,integer,text,text,text,integer) to authenticated;

alter table public.song_files add column if not exists notebook_number integer check(notebook_number between 1 and 9999);
drop index if exists public.presentation_number_v58;
create unique index if not exists presentation_number_notebook_v120 on public.song_files(collection_id,coalesce(notebook_number,0),source_number_v58) where presentation_only_v58;
create or replace function public.register_presentation_notebook_v120(p_collection_id uuid,p_number text,p_title text,p_file_name text,p_sha256 text,p_preview_sha256 text default null,p_first_line text default null,p_notebook integer default null) returns jsonb language plpgsql security definer set search_path=public as $$
declare num text;ext text;sid uuid;fid uuid;src uuid;ids uuid[];old public.song_files;original_path text;pdf_path text;result text:='existing';
begin
 if not(coalesce(auth.role()='service_role',false) or public.can_edit_content()) then raise exception 'Acces interzis.' using errcode='42501';end if;
 if p_number is null or p_number !~ '^[0-9]{1,4}$' or p_number::integer not between 1 and 9999 or length(trim(coalesce(p_title,''))) not between 1 and 300 or length(coalesce(p_file_name,'')) not between 1 and 240 or p_file_name ~ '[/\\]' then raise exception 'Număr, titlu sau nume de fișier invalid.';end if;
 ext:=lower(substring(p_file_name from '\.([^.]+)$'));
 if ext is null or ext not in ('ppt','pptx') or p_sha256 is null or p_sha256 !~ '^[a-f0-9]{64}$' or (p_preview_sha256 is not null and p_preview_sha256 !~ '^[a-f0-9]{64}$') then raise exception 'Format sau amprentă fișier invalidă.';end if;
 if public.is_choir_collection_v120(p_collection_id) and p_notebook is null then raise exception 'Alege caietul pentru Cor.';end if;
 if p_notebook is not null and (not public.is_choir_collection_v120(p_collection_id) or p_notebook not between 1 and 9999) then raise exception 'Caiet invalid.';end if;
 num:=lpad(p_number::integer::text,greatest(3,length(p_number::integer::text)),'0');
 perform 1 from public.song_collections where id=p_collection_id and is_active for update;
 if not found then raise exception 'Colecție indisponibilă.';end if;
 select * into old from public.song_files where collection_id=p_collection_id and notebook_number is not distinct from p_notebook and presentation_only_v58 and source_number_v58=num for update;
 if found then sid:=old.song_id;fid:=old.id;
  if sid is null or not exists(select 1 from public.songs where id=sid and is_active) then raise exception 'Cântarea legată a fost eliminată sau dezactivată. Verifică manual corespondentul.';end if;
 else
  select array_agg(distinct s.id) into ids from public.songs s join public.song_sources ss on ss.song_id=s.id where ss.collection_id=p_collection_id and ss.notebook_number is not distinct from p_notebook and public.song_number_fold_v57(ss.song_number)=public.song_number_fold_v57(num) and s.is_active and public.normalize_song_title_for_duplicates(s.title)=public.normalize_song_title_for_duplicates(p_title);
  if cardinality(ids)>1 then raise exception 'Mai multe cântări cu același număr și titlu. Unifică duplicatele înainte de import.';end if;
  if cardinality(ids)=1 then sid:=ids[1];result:='linked';else
   if exists(select 1 from public.song_sources ss join public.songs s on s.id=ss.song_id where ss.collection_id=p_collection_id and ss.notebook_number is not distinct from p_notebook and s.is_active and public.song_number_fold_v57(ss.song_number)=public.song_number_fold_v57(num)) then raise exception 'Numărul % există cu alt titlu. Alege colecția PPT separată sau verifică manual ediția.',num;end if;
   insert into public.songs(title) values(trim(p_title)) returning id into sid;result:='created';
  end if;
 end if;
 select id into src from public.song_sources where song_id=sid and collection_id=p_collection_id and notebook_number is not distinct from p_notebook and public.song_number_fold_v57(song_number)=public.song_number_fold_v57(num) order by created_at,id limit 1;
 if src is null then insert into public.song_sources(song_id,collection_id,song_number,notebook_number,source_title) values(sid,p_collection_id,num,p_notebook,p_file_name||case when nullif(trim(p_first_line),'') is null then '' else ' · '||left(trim(p_first_line),300) end) returning id into src;end if;
 if fid is not null and old.sha256_v58=p_sha256 and p_preview_sha256 is null then p_preview_sha256:=old.preview_sha256_v58;end if;
 original_path:='presentations/'||p_collection_id::text||'/'||num||'-'||p_sha256||'.'||ext;
 pdf_path:=case when p_preview_sha256 is null then null else 'presentations/'||p_collection_id::text||'/'||num||'-'||p_preview_sha256||'.pdf' end;
 if fid is null then
  insert into public.song_files(notebook_number,collection_id,song_id,file_name,file_type,storage_path,import_status,parser_notes,presentation_only_v58,source_number_v58,sha256_v58,preview_sha256_v58,preview_path_v58)
  values(p_notebook,p_collection_id,sid,p_file_name,ext::public.collection_source_type,original_path,'approved','Titlu și prezentare importate. Versurile nu au fost extrase.',true,num,p_sha256,p_preview_sha256,pdf_path) returning id into fid;
 else
  update public.song_files set file_name=p_file_name,file_type=ext::public.collection_source_type,storage_path=original_path,preview_path_v58=pdf_path,sha256_v58=p_sha256,preview_sha256_v58=p_preview_sha256,upload_complete_v58=case when sha256_v58 is not distinct from p_sha256 and preview_sha256_v58 is not distinct from p_preview_sha256 then upload_complete_v58 else false end where id=fid;
 end if;
 return (select jsonb_build_object('status',result,'songId',sid,'fileId',fid,'sourceId',src,'path',storage_path,'previewPath',preview_path_v58,'complete',upload_complete_v58) from public.song_files where id=fid);
end $$;
revoke all on function public.register_presentation_notebook_v120(uuid,text,text,text,text,text,text,integer) from public,anon;
grant execute on function public.register_presentation_notebook_v120(uuid,text,text,text,text,text,text,integer) to authenticated,service_role;
notify pgrst,'reload schema';
commit;
