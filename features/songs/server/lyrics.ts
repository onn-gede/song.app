"use server";
import { requireProfile } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { stripRepeatedSongTitleLines } from "@/lib/songTextCleanup";
import { safeSongReturnPath, songDetailHref } from "@/lib/return-path";

export type LyricsSaveResult = { ok: true; destination: string } | { ok: false; error: string };
export async function saveSongLyricsFormAction(data: FormData): Promise<LyricsSaveResult> {
  try {
    const { supabase } = await requireProfile("editor");
    const songId = String(data.get("song_id") || "");
    const title = String(data.get("title") || "").trim();
    const revision = String(data.get("expected_revision") || "");
    const count = Number(data.get("sections_count"));
    if (
      !/^[0-9a-f-]{36}$/i.test(songId) ||
      !/^\d+$/.test(revision) ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 500
    )
      throw new Error("Datele editorului sunt incomplete. Copiază textul înainte de reîncărcare.");
    const sections = Array.from({ length: count }, (_, index) => ({
      section_type: String(data.get(`section_type_${index}`) || "verse"),
      section_label: String(data.get(`section_label_${index}`) || "").trim(),
      content: stripRepeatedSongTitleLines(String(data.get(`section_content_${index}`) || "").trim(), title),
    })).filter((section) => section.content);
    const { error } = await supabase.rpc("save_song_lyrics_v114", {
      p_song: songId,
      p_expected_revision: revision,
      p_title: title,
      p_structure: String(data.get("structure") || "").trim() || null,
      p_sections: sections,
      p_status: String(data.get("import_status") || "") || null,
    });
    if (error)
      throw new Error(
        error.code === "40001"
          ? "Cântarea a fost modificată între timp. Textul tău este păstrat. Copiază-l și deschide versiunea actuală înainte de salvare."
          : error.message,
      );
    revalidatePath("/songs");
    revalidatePath(`/songs/${songId}`, "layout");
    revalidatePath("/review");
    revalidatePath("/dashboard");
    revalidatePath("/meetings", "layout");
    revalidatePath("/program", "layout");
    const destination =
      data.get("go_back_to_review") === "on"
        ? "/review"
        : songDetailHref(songId, safeSongReturnPath(String(data.get("return_to") || "")));
    return {
      ok: true,
      destination: `${destination}${destination.includes("?") ? "&" : "?"}lyrics_saved=${songId}.${Date.now()}`,
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Versurile nu au fost salvate." };
  }
}
