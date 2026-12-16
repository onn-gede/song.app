import type { ReactNode } from "react";
import type { SongProgramMetadata } from "@/lib/program-display";
import { SourceTags } from "./SourceTags";

/** Same metadata and order in the editor and the public list; print uses the same resolver. */
export function ProgramSongTags({
  metadata,
  commonControl,
}: {
  metadata: SongProgramMetadata;
  commonControl?: ReactNode;
}) {
  const { musicalKey, source, verseCount, isCongregational, bpm } = metadata;
  return (
    <>
      <span
        className={`badge program-musical-key${musicalKey ? "" : " is-missing"}`}
        title={
          musicalKey ? "Tonalitatea cântării în acest program" : "Completează tonalitatea din editorul piesei"
        }
      >
        Tonalitate {musicalKey || "—"}
      </span>
      <SourceTags source={source} />
      <span className="badge">{verseCount == null ? "Strofe: —" : `${verseCount} strofe`}</span>
      {commonControl ??
        (isCongregational ? <span className="badge congregational-tag">Cântare în comun</span> : null)}
      {bpm ? <span className="badge">{bpm} BPM</span> : null}
    </>
  );
}
