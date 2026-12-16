"use server";
import { LinkImportError, linkActionError, type LinkActionResult } from "@/lib/link-import/errors";
import { revalidatePath, refresh } from "next/cache";
import { requireProfile } from "@/lib/auth";
import {
  readSongUrl,
  normalizeSongUrl,
  sectionsFromLyrics,
  type LinkPreview,
  type LinkSection,
} from "@/lib/link-import/parser";
import { lyricsFromStructuredSections } from "@/lib/section-editor";
import { normalizeYouTubeUrl } from "@/lib/youtube";
import { isYouthCollection } from "@/lib/youtube-suggestions";
export type LinkMatch = { songId: string; title: string; sourceMatch: boolean };
export type LinkImportPreview = LinkPreview & { matches: LinkMatch[] };
async function previewSongLink(url: string): Promise<LinkImportPreview> {
  const { supabase } = await requireProfile("editor");
  const preview = await readSongUrl(url);
  const { data, error } = await supabase.rpc("find_link_song_matches", {
    p_source_key: preview.sourceKey,
    p_title: preview.title,
  });
  if (error)
    throw new LinkImportError(
      error.message.includes("find_link_song_matches")
        ? "Rulează UPDATE-V43.sql în baza existentă, apoi încearcă din nou."
        : "Pagina a fost citită, dar verificarea cântărilor existente nu este disponibilă momentan. Încearcă din nou.",
    );
  return { ...preview, matches: data || [] };
}
async function saveSongLink(input: {
  url: string;
  title: string;
  lyricsText: string;
  collectionIds: string[];
  existingSongId?: string | null;
  notes: string;
  structure: string;
  songNumber: string;
  sections?: LinkSection[];
  youtubeUrl?: string;
  notebooks?: Record<string, number>;
}) {
  const { supabase } = await requireProfile("editor");
  const source = normalizeSongUrl(input.url);
  if (
    !input.title.trim() ||
    input.title.length > 300 ||
    input.lyricsText.trim().length < 20 ||
    input.lyricsText.length > 100000
  )
    throw new LinkImportError("Verifică titlul și versurile înainte de salvare.");
  if (!Array.isArray(input.collectionIds) || !input.collectionIds.length || input.collectionIds.length > 20)
    throw new LinkImportError("Alege cel puțin o colecție, maximum 20.");
  if (input.notes.length > 5000 || input.structure.length > 500 || input.songNumber.length > 60)
    throw new LinkImportError("Câmpurile suplimentare sunt prea lungi.");
  const allowedTypes = new Set(["verse", "chorus", "bridge", "prechorus", "ending", "text"]);
  const originalSections = Array.isArray(input.sections)
    ? input.sections
        .slice(0, 500)
        .map((section, index) => ({
          section_type: allowedTypes.has(String(section.section_type))
            ? String(section.section_type)
            : "verse",
          section_label: String(section.section_label || `Strofa ${index + 1}`)
            .trim()
            .slice(0, 100),
          position: index + 1,
          content: String(section.content || "")
            .trim()
            .slice(0, 100000),
        }))
        .filter((section) => section.content)
    : [];
  const sections = originalSections.length ? originalSections : sectionsFromLyrics(input.lyricsText).sections;
  const reviewedLyrics = lyricsFromStructuredSections(sections);
  if (reviewedLyrics.length < 20 || reviewedLyrics.length > 100000)
    throw new LinkImportError("Verifică versurile și secțiunile înainte de salvare.");
  const { data, error } = await supabase.rpc("import_link_notebooks_v120", {
    p_data: {
      p_source_key: source.sourceKey,
      p_url: source.url,
      p_title: input.title.trim(),
      p_lyrics: reviewedLyrics,
      p_sections: sections,
      p_collection_ids: input.collectionIds,
      p_existing_song_id: input.existingSongId || null,
      p_notes: input.notes || null,
      p_structure: input.structure || null,
      p_song_number: input.songNumber || null,
    },
    p_notebooks: input.notebooks || {},
  });
  if (error)
    throw new LinkImportError(
      error.code === "23505" || /deja folosit/.test(error.message)
        ? "Numărul este deja folosit în colecția sau caietul ales. Alege alt număr ori cântarea existentă."
        : error.code === "PGRST202" || error.code === "42883"
          ? "Rulează UPDATE-V120.sql în proiectul Supabase SongApp înainte de import."
          : /caiet|Caiet/.test(error.message)
            ? "Verifică numărul caietului pentru Cor (între 1 și 9999)."
            : "Importul nu a putut fi salvat. Verifică colecțiile și numărul înainte de reîncercare.",
    );
  if (input.youtubeUrl?.trim()) {
    const { data: collections } = await supabase
      .from("song_collections")
      .select("id,name,short_code")
      .in("id", input.collectionIds);
    if (!(collections || []).some(isYouthCollection))
      throw new LinkImportError("Sugestia YouTube poate fi salvată doar pentru colecția de tineri.");
    const { error: youtubeError } = await supabase
      .from("songs")
      .update({ youtube_url: normalizeYouTubeUrl(input.youtubeUrl) })
      .eq("id", data.songId);
    if (youtubeError)
      throw new LinkImportError(
        "Cântarea a fost importată, dar linkul YouTube nu a putut fi salvat. Deschide cântarea pentru a-l adăuga.",
      );
  }
  for (const route of ["/songs", "/dashboard", "/collections", "/review"]) revalidatePath(route);
  revalidatePath(`/songs/${data.songId}`);
  refresh();
  return data as { songId: string; created: boolean; collectionsAdded: number };
}

export async function previewSongLinkAction(url: string): Promise<LinkActionResult<LinkImportPreview>> {
  try {
    return { ok: true, data: await previewSongLink(url) };
  } catch (error) {
    return {
      ok: false,
      error: linkActionError(
        error,
        "Citirea linkului nu a putut fi finalizată. Verifică sesiunea și conexiunea, apoi încearcă din nou.",
      ),
    };
  }
}
export async function saveSongLinkAction(input: Parameters<typeof saveSongLink>[0]) {
  try {
    return { ok: true as const, data: await saveSongLink(input) };
  } catch (error) {
    return {
      ok: false as const,
      error: linkActionError(
        error,
        "Salvarea nu a fost confirmată. Verifică în colecție înainte de reîncercare; textul este păstrat.",
      ),
    };
  }
}
