import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { buildProgramSlides, type PresentationItem } from "@/lib/presentation";
import { SongPresentation } from "@/components/SongPresentation";
export default async function ProgramPresentation({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ backup?: string; projection?: string; channel?: string }>;
}) {
  const [{ id }, query, { supabase }] = await Promise.all([params, searchParams, requireProfile()]);
  const { data: contentVersion, error: versionError } = await supabase.rpc("meeting_content_version_v114", {
    p_meeting: id,
  });
  if (versionError) throw new Error("Verifică UPDATE-V114.sql pentru proiecție.");
  const [
    { data: meeting, error: meetingError },
    { data: items, error },
    { data: snapshot, error: snapshotError },
  ] = await Promise.all([
    supabase.from("meetings").select("id,title,program_kind").eq("id", id).maybeSingle(),
    supabase
      .from("meeting_items")
      .select(
        "id,position,is_backup,item_type,moment_kind,moment_color,moment_opacity,performance_structure,custom_title,custom_text,selected_key,songs(title,default_key,lyrics_text,structure,verse_count_override,song_sections(id,position,section_label,section_type,content))",
      )
      .eq("meeting_id", id)
      .order("position"),
    supabase.rpc("get_meeting_snapshot_v46", { p_meeting_id: id }),
  ]);
  if (error || meetingError || snapshotError) throw new Error("Programul nu poate fi încărcat momentan.");
  if (!meeting) notFound();
  const channel = /^[a-z0-9-]{1,100}$/i.test(query.channel || "") ? query.channel : undefined;
  return (
    <SongPresentation
      songId={id}
      title={meeting.title}
      programKind={meeting.program_kind}
      slides={buildProgramSlides(
        (items || []).map((item: any) => ({
          ...item,
          ...Object.fromEntries(
            Object.entries((snapshot?.items || []).find((s: any) => s.id === item.id) || {}).filter(([k]) =>
              [
                "sources",
                "selected_source_id",
                "is_congregational",
                "moment_color",
                "moment_opacity",
              ].includes(k),
            ),
          ),
        })) as unknown as PresentationItem[],
        query.backup === "1",
      )}
      live
      initialVersion={contentVersion || ""}
      versionUrl={`/api/presentation-version?kind=meeting&id=${id}`}
      returnHref={`/meetings/${id}`}
      projectionMode={query.projection === "1" && !!channel}
      controlChannel={channel}
    />
  );
}
