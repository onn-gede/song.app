"use client";
import { songProgramMetadata, programMomentLabels as labels } from "@/lib/program-display";
import { useMeetingState } from "./MeetingState";
import { formatDateTime } from "@/lib/format";
import type { MeetingProgramItem } from "./MeetingProgramBoard";

export function MeetingPrintDocument({
  title,
  date,
  programKind = "official",
  principal: initialPrincipal,
  secondary: initialSecondary,
  items: initialItems,
}: {
  title: string;
  date: string;
  programKind?: string;
  principal: string | null;
  secondary: string[];
  items: MeetingProgramItem[];
}) {
  const state = useMeetingState();
  const items = state?.snapshot.items || initialItems;
  const principal = state?.snapshot.principal || initialPrincipal;
  const secondary = state?.snapshot.secondary || initialSecondary;

  return (
    <article className="meeting-print-document compact-print-program">
      <header>
        <span className="print-eyebrow">SongApp · Program</span>
        <h1>{title}</h1>
        <div className="print-program-meta">
          <p>
            <span>Data și ora</span>
            <strong>{formatDateTime(date)}</strong>
          </p>
          <p>
            <span>Tip</span>
            <strong>{programKind === "rehearsal" ? "Repetiție" : "Program oficial"}</strong>
          </p>
          {principal ? (
            <p>
              <span>Responsabil principal</span>
              <strong>{principal}</strong>
            </p>
          ) : null}
          {secondary.length ? (
            <p>
              <span>Responsabili secundari</span>
              <strong>{secondary.join(", ")}</strong>
            </p>
          ) : null}
        </div>
      </header>
      {[false, true].map((backup) => {
        const group = items
          .filter((item) => item.is_backup === backup)
          .sort((a, b) => a.position - b.position);
        if (!group.length) return null;
        let songPosition = 0;
        return (
          <section key={String(backup)}>
            <h2>{backup ? "Cântări backup" : "Program principal"}</h2>
            <ol className="print-program-list">
              {group.map((item) => {
                const isSong = !!item.song_id;
                const source = songProgramMetadata(item, item.songs).source;
                const position = isSong ? ++songPosition : null;
                return (
                  <li key={item.id} className={isSong ? "print-song" : "print-moment"}>
                    {isSong ? (
                      <>
                        <span className="print-item-position">{position}.</span>
                        <span className="print-song-number">{source?.number || "—"}</span>
                      </>
                    ) : null}
                    <span className="print-item-title">
                      {item.songs?.title ||
                        item.custom_title ||
                        labels[item.moment_kind || item.item_type] ||
                        "Moment"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </article>
  );
}
