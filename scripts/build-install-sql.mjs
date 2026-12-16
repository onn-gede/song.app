import fs from "node:fs";
import path from "node:path";
const dir = path.join(process.cwd(), "supabase", "migrations");
fs.mkdirSync("supabase/setup", { recursive: true });
fs.mkdirSync("supabase/updates", { recursive: true });
const migrations = fs
  .readdirSync(dir)
  .filter((file) => /^\d+.*\.sql$/.test(file) && !file.startsWith("003_"))
  .sort();
const read = (file) => fs.readFileSync(path.join(dir, file), "utf8");
fs.writeFileSync(
  "supabase/setup/INSTALL-NEW.sql",
  "-- INSTALARE NOUĂ, NUMAI PE O BAZĂ FĂRĂ SONGAPP.\n-- Nu include utilizatori, date demonstrative sau importul Bibliei.\n\n" +
    migrations.map((file) => `\n-- FILE: ${file}\n${read(file)}`).join("\n"),
);
const update = ["035_v41_1_full_bible_library_fixed.sql", "036_v42_stabilization.sql"];
fs.writeFileSync(
  "supabase/updates/UPDATE-V42.sql",
  `-- ACTUALIZARE pentru o bază SongApp cu migrările până la 034 aplicate.\n-- Creează mai întâi un backup. Nu rulează resetări și nu importă cântări.\nbegin;\ndo $$ begin
  if to_regclass('public.public_meeting_contributions') is null or to_regprocedure('public.upsert_external_song_title_lyrics(uuid,uuid,text,text,text,text,jsonb,text,boolean)') is null then
    raise exception 'Baza existentă nu are toate migrările anterioare. Oprește actualizarea și verifică instalarea.';
  end if;
end $$;\n` +
    update
      .map(
        (file) =>
          `\n-- FILE: ${file}\n${read(file)
            .replace(/^begin;\s*$/m, "")
            .replace(/^commit;\s*$/m, "")}`,
      )
      .join("\n") +
    "\ncommit;\n",
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V43.sql",
  "-- ACTUALIZARE v42 → v43, pe ACELAȘI proiect Supabase. Nu este instalare nouă.\n" +
    read("037_v43_link_import.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V44.sql",
  "-- ACTUALIZARE v43/v43.1 → v44, pe baza existentă. Nu este instalare nouă.\n" +
    read("038_v44_library_search.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V45.sql",
  "-- ACTUALIZARE v44 → v45 pe ACELAȘI proiect Supabase. Păstrează datele existente.\n" +
    read("039_v45_program_fixes.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V46.sql",
  "-- ACTUALIZARE v45 → v46 pe ACELAȘI proiect Supabase.\n" +
    read("040_v46_usage_and_live_program.sql") +
    "\n" +
    read("041_v46_youth_keys.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V47.sql",
  "-- ACTUALIZARE v45/v46 → v47 pe ACELAȘI proiect Supabase. Include dependențele și raportul gamelor din v46.\n" +
    read("040_v46_usage_and_live_program.sql") +
    "\n" +
    read("041_v46_youth_keys.sql") +
    "\n" +
    read("042_v47_workflows.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V48.sql",
  "-- ACTUALIZARE v47/v47.1 → v48 pe ACELAȘI proiect Supabase.\n" + read("043_v48_access_audit.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V49.sql",
  "-- ACTUALIZARE v48 → v49 pe ACELAȘI proiect Supabase.\n" + read("044_v49_program_creation_search.sql"),
);

console.log("SQL pregătit în supabase/setup și supabase/updates. Nu s-a executat SQL pe bază.");

fs.writeFileSync(
  "supabase/updates/UPDATE-V52.sql",
  "-- ACTUALIZARE v51 / bază v49 → v52 pe ACELAȘI proiect Supabase.\n" +
    read("045_v52_collections_planning.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V53.sql",
  "-- ACTUALIZARE v52 → v53 pe ACELAȘI proiect Supabase. Păstrează datele existente.\n" +
    read("046_v53_program_ui.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V54.sql",
  "-- ACTUALIZARE v53 → v54, pe aceeași bază Supabase.\n" + read("047_v54_program_notifications.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V55.sql",
  "-- ACTUALIZARE v54 → v55: import local Carte roșie. Nu importă date automat.\n" +
    read("048_v55_red_book_import.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V56.sql",
  "-- ACTUALIZARE v55 → v56 pe baza existentă.\n" + read("049_v56_library_activity.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V57.sql",
  "-- ACTUALIZARE după v56, pe aceeași bază.\n" +
    read("050_v57_search_add_ui.sql") +
    "\n" +
    read("051_v57_books_repair.sql"),
);
fs.writeFileSync("supabase/updates/UPDATE-V57-1-SAFE-IMPORT.sql", read("052_v57_1_safe_import.sql"));
fs.writeFileSync(
  "supabase/updates/UPDATE-V58.sql",
  "-- Actualizare după v57 sau v57.1, în aceeași bază. Nu importă și nu arhivează cântări.\n" +
    read("052_v57_1_safe_import.sql") +
    "\n" +
    read("053_v58_presentation_import.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V59.sql",
  "-- După v58, în aceeași bază.\n" + read("054_v59_public_moment_types.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V62.sql",
  "-- După v59/v61, în aceeași bază.\n" + read("055_v62_program_details.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V63.sql",
  "-- După v62, în aceeași bază.\n" + read("056_v63_current_usage.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V64.sql",
  "-- După v63, pe aceeași bază.\n" + read("057_v64_backup.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V65.sql",
  "-- După v64, pe aceeași bază. Nu repară automat versurile.\n" + read("058_v65_program_polish.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V66.sql",
  "-- După v65, pe aceeași bază. Nu modifică utilizatori sau sesiuni în bază.\n" +
    read("059_v66_welcome.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V67.sql",
  "-- După v66, pe aceeași bază. Limitează doar lista publică de la intrare, nu șterge programe.\n" +
    read("060_v67_welcome_selection.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V73.sql",
  "-- Pe aceeași bază, după v67. Nu importă și nu șterge date.\n" +
    read("061_v73_public_proposal_limits.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V74.sql",
  "-- După v67 / v72 / v73, pe aceeași bază. Nu șterge date.\n" +
    read("054_v59_public_moment_types.sql") +
    "\n" +
    read("061_v73_public_proposal_limits.sql") +
    "\n" +
    read("062_v74_legacy_public_rpc.sql"),
);

fs.writeFileSync("supabase/updates/UPDATE-V78.sql", read("063_v78_song_management.sql"));
fs.writeFileSync(
  "supabase/updates/UPDATE-V79.sql",
  "-- Pachet cumulativ peste v77. Include v78 și v79; nu rula separat UPDATE-V78.sql.\n" +
    read("063_v78_song_management.sql") +
    "\n" +
    read("064_v79_rehearsals_projection_authorship.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V80.sql",
  "-- Pachet cumulativ peste v77. Include v78, v79 și v80; nu rula separat UPDATE-V78.sql sau UPDATE-V79.sql.\n" +
    read("063_v78_song_management.sql") +
    "\n" +
    read("064_v79_rehearsals_projection_authorship.sql") +
    "\n" +
    read("065_v80_moments_live_labels.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V83.sql",
  "-- Actualizare v83 peste v80. Păstrează toate datele și adaugă salvarea robustă a tonalității plus linkul YouTube.\n" +
    read("066_v83_tonality_youtube.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V84.sql",
  "-- Actualizare v84 peste v83. Adaugă wishlisturile și media publică.\n" +
    read("067_v84_playlists_public_media.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V100.sql",
  "-- Pachet cumulativ peste v83. Include wishlisturile v84 și mutarea în program din v100.\n" +
    read("067_v84_playlists_public_media.sql") +
    "\n" +
    read("068_v100_wishlist_move.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V103.sql",
  "-- Pachet cumulativ peste v83. Include wishlisturile, mutarea în program și publicarea controlată.\n" +
    read("067_v84_playlists_public_media.sql") +
    "\n" +
    read("068_v100_wishlist_move.sql") +
    "\n" +
    read("069_v103_public_wishlist.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V104.sql",
  "-- Pachet cumulativ peste v83. Wishlist public colaborativ, cu adăugare directă și eliminare ulterioară de către echipă.\n" +
    read("067_v84_playlists_public_media.sql") +
    "\n" +
    read("068_v100_wishlist_move.sql") +
    "\n" +
    read("069_v103_public_wishlist.sql") +
    "\n" +
    read("070_v104_public_wishlist_direct.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V106.sql",
  "-- Actualizare v106 peste v104/v105. Programele devin publice implicit, cu oprire/reactivare, și adaugă repararea punctuală a primului vers.\n" +
    read("071_v106_public_programs_song_repair.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V108.sql",
  "-- Actualizare v108 peste v106/v107. Păstrează tonalitățile introduse manual și completează numai valorile lipsă identificate sigur în colecția de tineri.\n" +
    read("072_v108_youth_keys.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V109.sql",
  "-- Actualizare v109 peste v108. Adaugă confirmarea sigură a versurilor deja corecte și o include în backup.\n" +
    read("073_v109_lyrics_confirmation.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V110.sql",
  "-- Actualizare v110 peste v109. Extinde în siguranță lista mobilă fără paginare.\n" +
    read("074_v110_library_mobile_filters.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V112.sql",
  "-- Actualizare v112 peste v110/v111. Stabilizează căutarea și prioritizează potrivirile exacte.\n" +
    read("075_v112_search_stability.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V114.sql",
  "-- Actualizare v114.1 peste v112/v113/v114, pe proiectul SongApp existent. Păstrează datele.\n" +
    read("20261205201330_v114_security_performance.sql") +
    "\n" +
    read("20261205210637_v114_1_navigation_audit.sql"),
);
fs.writeFileSync(
  "supabase/updates/UPDATE-V115.sql",
  "-- Actualizare v115 peste v112/v113/v114/v114.1. Include corecțiile anterioare și biblioteca guest.\n" +
    read("20261205201330_v114_security_performance.sql") +
    "\n" +
    read("20261205210637_v114_1_navigation_audit.sql") +
    "\n" +
    read("20261206180824_v115_guest_library.sql"),
);

fs.writeFileSync(
  "supabase/updates/UPDATE-V120.sql",
  "-- Actualizare SongApp existent. Pastreaza ID-urile, programele si istoricul.\n" +
    read("20261216190000_v120_import_notebooks.sql"),
);
