-- Actualizare v112 peste v110/v111. Stabilizează căutarea și prioritizează potrivirile exacte.
begin;

-- Căutarea din bibliotecă tratează caracterele introduse ca text literal și
-- ordonează întâi potrivirile exacte. Păstrează aceeași semnătură RPC.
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
        'source_id',ss.id,'song_number',ss.song_number,'source_title',ss.source_title,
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

revoke all on function public.list_song_library_v46(uuid,uuid,text,text,text,text,integer,integer,text) from public,anon;
grant execute on function public.list_song_library_v46(uuid,uuid,text,text,text,text,integer,integer,text) to authenticated;

notify pgrst,'reload schema';
commit;
