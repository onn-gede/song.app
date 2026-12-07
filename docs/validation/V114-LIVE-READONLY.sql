-- Rulează numai în proiectul Supabase SongApp, în SQL Editor.
-- Nu modifică tabele, funcții, date, granturi sau politici.
-- Granturile de tabel NU echivalează cu accesul efectiv la toate rândurile:
-- trebuie interpretate împreună cu RLS, politicile și funcțiile SECURITY DEFINER.
begin read only;
set local statement_timeout = '5s';

-- 1. RLS și privilegii de tabel.
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced,
       has_table_privilege('anon', c.oid, 'SELECT') as anon_select,
       has_table_privilege('anon', c.oid, 'INSERT') as anon_insert,
       has_table_privilege('anon', c.oid, 'UPDATE') as anon_update,
       has_table_privilege('anon', c.oid, 'DELETE') as anon_delete
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','storage') and c.relkind in ('r','p')
order by n.nspname,c.relname;

-- 2. Politicile efective; publicarea intenționată prin RPC nu cere acces anon la tabele.
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_policies where schemaname in ('public','storage')
order by schemaname,tablename,policyname;

-- 3. Funcțiile privilegiate executabile de anon/authenticated.
-- Unele sunt API public intenționat. Nu revoca automat toate aceste drepturi.
select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer,p.proconfig,
       has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
       has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.prosecdef
order by p.proname,arguments;

-- 4. Definițiile folosite pentru verificarea diferențelor față de cod.
select p.proname,pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in (
 'update_future_meeting_v84','current_user_role','can_edit_content',
 'list_song_library_v46','get_shared_meeting_v79','record_auth_failure_v48'
) order by p.proname;

-- 5. Bucketul fișierelor, fără listarea documentelor sau a conținutului lor.
select id,name,public,file_size_limit,allowed_mime_types
from storage.buckets where id='song-files';

-- 6. Dimensiuni și contoare cumulative; nu sunt planuri de execuție.
select relname,n_live_tup,n_dead_tup,seq_scan,idx_scan,
       pg_size_pretty(pg_total_relation_size(relid)) as total_size,
       last_autovacuum,last_autoanalyze
from pg_stat_user_tables where schemaname='public'
order by pg_total_relation_size(relid) desc limit 25;

-- 7. Indexurile relevante. Nu adăuga indexuri duplicate fără analiza planurilor.
select tablename,indexname,indexdef from pg_indexes
where schemaname='public' and tablename in (
 'songs','song_sources','song_sections','song_categories','meeting_items',
 'meetings','activity_log_v48','profiles','meeting_share_links'
) order by tablename,indexname;

commit;
