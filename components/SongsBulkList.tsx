"use client";
import { SongLyricsTooltip } from "./SongLyricsTooltip";
import { AssignSongCategory } from "./AssignSongCategory";
import Link from "next/link";
import { PresentationLaunchButton } from "./PresentationLaunchButton";
import { collectionStyle } from "@/lib/collection-colors";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { bulkDeleteSongsAction } from "@/features/songs/server/actions";
import { AddSongToMeeting } from "./AddSongToMeeting";
import { Icon } from "./Icon";
type SongRow = {
  times_sung?: number;
  last_used_at?: string | null;
  id: string;
  title: string;
  default_key?: string | null;
  bpm?: number | null;
  structure?: string | null;
  song_sources?: Array<{
    source_id?: string;
    song_number?: string | null;
    notebook_number?: number | null;
    source_title?: string | null;
    song_collections?: { id?: string; name?: string; short_code?: string | null } | null;
  }>;
  song_categories?: Array<{ categories?: { name?: string } | null }>;
  song_files?: Array<{ import_status?: string | null }>;
  scheduled_programs?: Array<{
    id: string;
    title: string;
    meeting_date: string;
    program_kind?: "official" | "rehearsal";
    is_backup?: boolean;
  }>;
};
export function SongsBulkList({
  songs,
  canManage = false,
  collections = [],
  categories = [],
  unpaginated = false,
}: {
  categories?: Array<{ id: string; name: string }>;
  songs: SongRow[];
  canManage?: boolean;
  collections?: Array<{ id: string; color?: string | null; is_active?: boolean }>;
  unpaginated?: boolean;
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [selecting, setSelecting] = useState(false),
    [ids, setIds] = useState<string[]>([]),
    [confirm, setConfirm] = useState("");
  const selected = useMemo(() => new Set(ids), [ids]);
  const all = songs.length > 0 && ids.length === songs.length;
  const listReturn = `${pathname}${params.toString() ? `?${params}` : ""}`;
  const [visibleCount, setVisibleCount] = useState(60);
  useEffect(() => {
    const target = window.location.hash.match(/^#song-(.+)$/)?.[1];
    const position = target ? songs.findIndex((song) => song.id === target) : -1;
    setVisibleCount(Math.max(60, position + 20));
  }, [songs]);
  const visibleSongs = unpaginated ? songs.slice(0, visibleCount) : songs;
  useEffect(() => {
    const sentinel = document.getElementById("library-more-sentinel");
    if (!sentinel || visibleSongs.length >= songs.length || !unpaginated) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisibleCount((value) => value + 60);
      },
      { rootMargin: "800px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleSongs.length, songs.length, unpaginated]);
  const rememberPosition = (songId: string) => {
    const url = new URL(window.location.href);
    url.hash = `song-${songId}`;
    window.history.replaceState(window.history.state, "", url);
  };
  const restoredPosition = useRef("");
  useEffect(() => {
    if (!window.location.hash.startsWith("#song-")) return;
    const id = window.location.hash.slice(1);
    const key = `${listReturn}#${id}`;
    const target = document.getElementById(id);
    if (!target || restoredPosition.current === key) return;
    const frame = window.requestAnimationFrame(() => {
      target.scrollIntoView({ block: "center" });
      restoredPosition.current = key;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [visibleSongs.length, listReturn]);
  return (
    <div className="song-list-v44">
      <div className="song-list-controls">
        <div className="song-list-legend">
          <Icon name="list" size={16} />
          <span>Titlu și colecție</span>
        </div>
        {canManage ? (
          <button
            type="button"
            className={`quiet-button${selecting ? " is-active" : ""}`}
            onClick={() => {
              setSelecting(!selecting);
              setIds([]);
              setConfirm("");
            }}
          >
            {selecting ? "Renunță la selecție" : "Selectează cântări"}
          </button>
        ) : null}
      </div>
      {selecting ? (
        <form className="selection-toolbar-v44" action={bulkDeleteSongsAction}>
          <input type="hidden" name="current_query" value={params.toString()} />
          {ids.map((id) => (
            <input key={id} type="hidden" name="song_ids" value={id} />
          ))}
          <label>
            <input type="checkbox" checked={all} onChange={() => setIds(all ? [] : songs.map((s) => s.id))} />
            Selectează pagina
          </label>
          <span>{ids.length} selectate</span>
          {ids.length ? (
            <>
              <label className="sr-only" htmlFor="bulk-confirm">
                Confirmă ștergerea scriind STERGE
              </label>
              <input
                id="bulk-confirm"
                className="input"
                name="confirm"
                placeholder="Scrie STERGE"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
              <button type="submit" className="btn danger" disabled={confirm !== "STERGE"}>
                Șterge selectate
              </button>
            </>
          ) : null}
        </form>
      ) : null}
      <div className="song-column-head" aria-hidden="true">
        <span />
        <span>Cântare</span>
        <span>Tonalitate</span>
        <span>Tempo</span>
        <span />
      </div>
      <div className="song-rows-v44">
        {visibleSongs.map((song) => {
          const returnTo = `${listReturn}#song-${song.id}`;
          const detailHref = `/songs/${song.id}?returnTo=${encodeURIComponent(returnTo)}`;
          const primary =
            (song.song_sources || []).find((s) => s.song_collections?.id === params.get("collection")) ||
            song.song_sources?.[0];
          const sourceColor = collections.find((c) => c.id === primary?.song_collections?.id);
          const sources = (song.song_sources || []).map(
            (s) =>
              `${s.song_collections?.short_code || s.song_collections?.name || "Colecție"}${s.notebook_number ? ` · Caiet ${s.notebook_number}` : ""}${s.song_number ? ` · ${s.song_number}` : ""}`,
          );
          const cats = (song.song_categories || []).map((c) => c.categories?.name).filter(Boolean);
          const review = (song.song_files || []).some((f) => f.import_status === "needs_review");
          return (
            <article
              id={`song-${song.id}`}
              key={song.id}
              className={`song-library-row collection-colored${selected.has(song.id) ? " is-selected" : ""}`}
              style={collectionStyle(sourceColor)}
              data-song-presentation={`/songs/${song.id}/present?returnTo=${encodeURIComponent(returnTo)}`}
            >
              {selecting ? (
                <label className="song-select-v44" aria-label={`Selectează ${song.title}`}>
                  <input
                    type="checkbox"
                    checked={selected.has(song.id)}
                    onChange={() =>
                      setIds((current) =>
                        current.includes(song.id)
                          ? current.filter((id) => id !== song.id)
                          : [...current, song.id],
                      )
                    }
                  />
                </label>
              ) : (
                <span className="song-library-mark">
                  <Icon name="music" size={20} />
                </span>
              )}
              <Link
                prefetch={false}
                className="song-library-content"
                href={detailHref}
                onClick={() => rememberPosition(song.id)}
              >
                <span className="song-library-title">{song.title}</span>
                <span className="song-library-meta">
                  {sources.length ? (
                    <span>
                      {sources.slice(0, 2).join("  /  ")}
                      {sources.length > 2 ? ` +${sources.length - 2}` : ""}
                    </span>
                  ) : (
                    <span>Fără colecție</span>
                  )}
                  {cats.length ? (
                    <>
                      <span className="meta-separator">·</span>
                      <span>{cats.join(", ")}</span>
                    </>
                  ) : null}
                  {review ? (
                    <span className="review-indicator">
                      <i />
                      De verificat
                    </span>
                  ) : null}
                  {song.scheduled_programs?.length ? (
                    <span
                      className="scheduled-program-indicator"
                      title={song.scheduled_programs
                        .map(
                          (program) =>
                            `${program.program_kind === "rehearsal" ? "Repetiție" : "Program"}: ${program.title}${program.is_backup ? " · backup" : ""}`,
                        )
                        .join("\n")}
                    >
                      ✓ În{" "}
                      {song.scheduled_programs.length === 1
                        ? "program"
                        : `${song.scheduled_programs.length} programe`}
                    </span>
                  ) : null}
                </span>
              </Link>
              <div className="song-library-key">
                {song.default_key ? <span>{song.default_key}</span> : <small>—</small>}
                {song.last_used_at && Number(song.times_sung || 0) > 0 ? (
                  <details className="song-usage-disclosure">
                    <summary
                      title="Utilizări în programe trecute"
                      aria-label={`${song.times_sung} utilizări în programe trecute`}
                    >
                      {song.times_sung}×
                    </summary>
                    <div>
                      <strong>Utilizări în programe trecute</strong>
                      <span>
                        Ultima:{" "}
                        <time dateTime={song.last_used_at}>
                          {new Date(song.last_used_at).toLocaleDateString("ro-RO", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Europe/Bucharest",
                          })}
                        </time>
                      </span>
                    </div>
                  </details>
                ) : null}
              </div>
              <div className="song-library-tempo">
                {song.bpm ? (
                  <>
                    {song.bpm}
                    <small>BPM</small>
                  </>
                ) : (
                  <small>—</small>
                )}
              </div>
              <div className="song-library-actions">
                <SongLyricsTooltip songId={song.id} title={song.title} />
                {canManage ? <AssignSongCategory songId={song.id} categories={categories} /> : null}
                <PresentationLaunchButton
                  href={`/songs/${song.id}/present?returnTo=${encodeURIComponent(returnTo)}`}
                  showPairs={false}
                  label=""
                  className="song-present-button"
                  onLaunch={() => rememberPosition(song.id)}
                />
                <PresentationLaunchButton
                  href={`/songs/${song.id}/present?lines=2&returnTo=${encodeURIComponent(returnTo)}`}
                  label="2×2"
                  icon={false}
                  showPairs={false}
                  className="song-present-button presentation-pairs-secondary"
                  onLaunch={() => rememberPosition(song.id)}
                />
                {canManage ? (
                  <AddSongToMeeting
                    songId={song.id}
                    songTitle={song.title}
                    defaultKey={song.default_key}
                    existingMeetingIds={(song.scheduled_programs || []).map((program) => program.id)}
                    compact
                    sourceOptions={(song.song_sources || [])
                      .filter(
                        (s) =>
                          s.source_id &&
                          collections.find((c) => c.id === s.song_collections?.id)?.is_active !== false,
                      )
                      .map((s) => ({
                        id: s.source_id!,
                        name:
                          (s.song_collections?.name || "Colecție") +
                          (s.notebook_number ? ` · Caiet ${s.notebook_number}` : ""),
                        number: s.song_number || null,
                        color: collections.find((c) => c.id === s.song_collections?.id)?.color,
                      }))}
                  />
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
      {!songs.length ? (
        <div className="empty-state-v44">
          <span>
            <Icon name="search" size={30} />
          </span>
          <h2>Nicio cântare găsită</h2>
          <p>Încearcă un alt cuvânt sau elimină unul dintre filtre.</p>
          <Link prefetch={false} className="btn secondary" href="/songs?page=1">
            Vezi toate cântările
          </Link>
        </div>
      ) : null}
      {visibleSongs.length < songs.length ? (
        <div id="library-more-sentinel">
          <button
            type="button"
            className="btn secondary"
            onClick={() => setVisibleCount((value) => value + 60)}
          >
            Încarcă următoarele cântări
          </button>
        </div>
      ) : null}
    </div>
  );
}
