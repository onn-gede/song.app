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
