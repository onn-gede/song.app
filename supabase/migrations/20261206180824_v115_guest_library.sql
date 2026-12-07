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
