import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SongPresentation } from "@/components/SongPresentation";
import { stripRepeatedSongTitleLines } from "@/lib/songTextCleanup";
import { safeSongReturnPath } from "@/lib/return-path";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string; projection?: string; channel?: string }>;
};

function labelForSection(section: any, index: number) {
  if (section.section_label) return section.section_label;
  const type = String(section.section_type || "").toLowerCase();
  if (type === "chorus") return "Refren";
  if (type === "bridge") return "Bridge";
  if (type === "prechorus") return "Pre-refren";
  if (type === "ending") return "Final";
  if (type === "text") return "Text";
  return `Strofa ${index + 1}`;
}

export default async function SongPresentationPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { returnTo, projection, channel: rawChannel } = await searchParams;
  const supabase = await createClient();

  const [{ data: song }, { data: sections }] = await Promise.all([
    supabase.from("songs").select("id,title,default_key,lyrics_text").eq("id", id).single(),
    supabase
      .from("song_sections")
      .select("id,section_type,section_label,position,content")
      .eq("song_id", id)
      .order("position"),
  ]);

  if (!song) notFound();

  if (!(sections || []).some((s) => s.content?.trim()) && !song.lyrics_text?.trim()) {
    const { data: file } = await supabase
      .from("song_files")
      .select("id")
      .eq("song_id", id)
      .eq("presentation_only_v58", true)
      .eq("upload_complete_v58", true)
      .not("preview_path_v58", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (file)
      redirect(`/songs/${id}/files/${file.id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`);
  }
  const slides = (sections || []).map((section: any, index: number) => ({
    id: section.id || `section-${index}`,
    label: labelForSection(section, index),
    content: stripRepeatedSongTitleLines(section.content || "", song.title),
    lyricsOnly: true,
  }));

  const safeReturn = safeSongReturnPath(returnTo) || undefined;
  const channel = /^[a-z0-9-]{1,100}$/i.test(rawChannel || "") ? rawChannel : undefined;
  return (
    <SongPresentation
      songId={song.id}
      title={song.title}
      slides={slides}
      fallbackLyrics={song.lyrics_text}
      defaultKey={song.default_key}
      lyricsOnly
      live
      returnHref={safeReturn}
      projectionMode={projection === "1" && !!channel}
      controlChannel={channel}
    />
  );
}
