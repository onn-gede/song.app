"use client";
import { requestJson } from "@/lib/client-request";
import { useId } from "react";
import { SongLyricsTooltip } from "./SongLyricsTooltip";
import { addProgramSong } from "@/lib/program-add";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { addSongToMeetingAction } from "@/features/meetings/server/actions";
import type { RecentUsage, SongSearchResult } from "@/features/meetings/types";
import { collectionStyle, primarySource, type CollectionSource } from "@/lib/collection-colors";
import { eventDateTime, monthOf, scheduleEventLabel } from "@/lib/song-schedule";
import { useMeetingState } from "./MeetingState";
import { SourceTags } from "./SourceTags";
import { SongScheduleModal } from "./SongScheduleModal";
import { AddMomentModal } from "./AddMomentModal";
export function AddSongsPanel({
  meetingId,
  initiallyOpen = true,
}: {
  meetingId: string;
  recentUsage?: Record<string, RecentUsage>;
  initiallyOpen?: boolean;
}) {
  const searchId = useId();
  const receipt = useRef<{ key: string; id: string } | null>(null);
  const state = useMeetingState(),
    input = useRef<HTMLInputElement>(null),
    adding = useRef(false);
  const [open, setOpen] = useState(initiallyOpen),
    [moment, setMoment] = useState(false),
    [calendar, setCalendar] = useState<SongSearchResult | null>(null);
  const [query, setQuery] = useState(""),
    [results, setResults] = useState<SongSearchResult[]>([]),
    [searching, setSearching] = useState(false),
    [composing, setComposing] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [pending, start] = useTransition();
  const [advanced, setAdvanced] = useState(false),
    [filters, setFilters] = useState({ collection: "", category: "", key: "" }),
    [options, setOptions] = useState<{
      collections: Array<{ id: string; name: string }>;
      categories: Array<{ id: string; name: string }>;
      keys: string[];
    }>({ collections: [], categories: [], keys: [] });
  useEffect(() => {
    if (!advanced) return;
    const c = new AbortController();
    requestJson<typeof options>("/api/songs/search-options", { signal: c.signal, cache: "no-store" })
      .then(setOptions)
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [advanced]);
  const [usageVersion, setUsageVersion] = useState(0);
  const cache = useRef(new Map<string, { at: number; rows: SongSearchResult[] }>());
  useEffect(() => {
    const changed = () => {
      cache.current.clear();
      setUsageVersion((n) => n + 1);
    };
    const storage = (e: StorageEvent) => {
      if (e.key === "songapp:program-updated") changed();
    };
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel("songapp-programs");
      channel.onmessage = changed;
    } catch {}
    window.addEventListener("focus", changed);
    window.addEventListener("online", changed);
    window.addEventListener("storage", storage);
    return () => {
      channel?.close();
      window.removeEventListener("focus", changed);
      window.removeEventListener("online", changed);
      window.removeEventListener("storage", storage);
    };
  }, []);
  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    const trimmed = query.trim(),
      controller = new AbortController();
    let active = true;
    if (composing) {
      setSearching(false);
      return;
    }
    if (!open || (trimmed.length < 2 && !/^\d$/.test(trimmed) && !Object.values(filters).some(Boolean))) {
      setResults([]);
      setSearching(false);
      setError("");
      return;
    }
    const cacheKey = JSON.stringify([trimmed.toLowerCase(), filters, state?.snapshot.revision, usageVersion]);
    const cached = cache.current.get(cacheKey);
    if (cached && Date.now() - cached.at < 30000) {
      setResults(cached.rows);
      setSearching(false);
      return;
    }
    setSearching(true);
    setResults([]);
    setError("");
    const timer = setTimeout(async () => {
      try {
        const rows = await requestJson<SongSearchResult[]>(
          `/api/songs/search?q=${encodeURIComponent(trimmed)}&exclude=${encodeURIComponent(meetingId)}&${new URLSearchParams(filters)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (active) {
          if (cache.current.size > 40) cache.current.clear();
          cache.current.set(cacheKey, { at: Date.now(), rows });
          setResults(rows);
        }
      } catch (e) {
        if (active && !controller.signal.aborted)
          setError(e instanceof Error ? e.message : "Căutarea a eșuat.");
      } finally {
        if (active) setSearching(false);
      }
    }, 180);
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, meetingId, open, filters, state?.snapshot.revision, usageVersion, composing]);
  function add(song: SongSearchResult, backup: boolean, source: CollectionSource | null) {
    if (adding.current) return;
    adding.current = true;
    const key = [meetingId, song.song_id, source?.source_id, backup].join(":");
    if (receipt.current?.key !== key) receipt.current = { key, id: crypto.randomUUID() };
    setError("");
    setMessage("");
    start(async () => {
      try {
        const saved = await addProgramSong({
          meetingId,
          songId: song.song_id,
          sourceId: source?.source_id || null,
          isBackup: backup,
          selectedKey: song.default_key,
          requestId: receipt.current!.id,
        });
        state?.apply(saved);
        receipt.current = null;
        cache.current.clear();
        setQuery("");
        setResults([]);
        setSearching(false);
        input.current?.focus({ preventScroll: true });
        setMessage(backup ? "Cântare adăugată în backup." : "Cântare adăugată în program.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Adăugarea a eșuat.");
      } finally {
        adding.current = false;
      }
    });
  }
  return (
    <section className="program-composer print-hide">
      <div className="program-add-controls">
        <button
          type="button"
          className={"btn " + (open ? "" : "secondary")}
          aria-expanded={open}
          aria-controls={searchId}
          onClick={() => setOpen((v) => !v)}
        >
          + Adaugă cântări
        </button>
        <button type="button" className="btn secondary" onClick={() => setMoment(true)}>
          + Adaugă moment
        </button>
      </div>
      {open ? (
        <section className="program-song-search" id={searchId}>
          {message ? (
            <p className="success" role="status">
              {message}
            </p>
          ) : null}
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <label className="sr-only" htmlFor={searchId + "-input"}>
            Caută cântări pentru program
          </label>
          <input
            id={searchId + "-input"}
            ref={input}
            className="input"
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={160}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={(event) => {
              setQuery(event.currentTarget.value);
              setComposing(false);
            }}
            placeholder="Caută titlu, versuri sau număr (ex: 380)"
          />
          {query ? (
            <button
              type="button"
              className="quiet-button search-reset"
              aria-label="Șterge căutarea din program"
              onClick={() => {
                setQuery("");
                setMessage("");
                input.current?.focus();
              }}
            >
              Șterge căutarea
            </button>
          ) : null}
          {error ? (
            <button
              type="button"
              className="quiet-button"
              onClick={() => {
                cache.current.clear();
                setUsageVersion((n) => n + 1);
              }}
            >
              Reîncearcă căutarea
            </button>
          ) : null}
          <p className="song-search-status" aria-live="polite">
            {searching
              ? "Se caută…"
              : results.length
                ? `${results.length} ${results.length === 1 ? "cântare găsită" : "cântări găsite"} · alege colecția`
                : query.trim().length >= 2
                  ? "Nicio cântare găsită."
                  : "Scrie titlul sau numărul cântării."}
          </p>
          <div className="advanced-search-tools">
            <button
              type="button"
              className="quiet-button"
              aria-expanded={advanced}
              aria-controls={searchId + "-advanced"}
              onClick={() => setAdvanced(!advanced)}
            >
              Căutare avansată{" "}
              {Object.values(filters).filter(Boolean).length
                ? `(${Object.values(filters).filter(Boolean).length})`
                : ""}{" "}
              {advanced ? "▴" : "▾"}
            </button>
            {Object.values(filters).some(Boolean) ? (
              <button
                type="button"
                className="quiet-button"
                onClick={() => setFilters({ collection: "", category: "", key: "" })}
              >
                Resetează filtrele
              </button>
            ) : null}
          </div>
          {advanced ? (
            <div className="advanced-search-fields" id={searchId + "-advanced"}>
              <label className="label">
                Colecție
                <select
                  className="select"
                  value={filters.collection}
                  onChange={(e) => setFilters({ ...filters, collection: e.target.value })}
                >
                  <option value="">Toate colecțiile</option>
                  {options.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="label">
                Categorie
                <select
                  className="select"
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                >
                  <option value="">Toate categoriile</option>
                  {options.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="label">
                Tonalitate
                <select
                  className="select"
                  value={filters.key}
                  onChange={(e) => setFilters({ ...filters, key: e.target.value })}
                >
                  <option value="">Toate tonalitățile</option>
                  {options.keys.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
          <div className="song-search-results" aria-busy={searching}>
            {results.flatMap((song) => {
              const numeric = query
                .trim()
                .replace(/^nr\.?\s*/i, "")
                .replace(/^0+(?=\d)/, "");
              const activeSources = song.sources?.filter((s) => s.is_active !== false);
              const exact = activeSources?.filter(
                (s) => String(s.number || "").replace(/^0+(?=\d)/, "") === numeric,
              );
              const variants = exact?.length ? exact : activeSources?.length ? activeSources : [null];
              return variants.map((source) => (
                <article
                  className="song-pick-row collection-colored"
                  key={song.song_id + ":" + (source?.source_id || "none")}
                  style={collectionStyle(source)}
                >
                  <div className="song-pick-content">
                    <Link
                      href={`/songs/${song.song_id}?returnTo=${encodeURIComponent(`/meetings/${meetingId}`)}`}
                      className="row-title"
                    >
                      {song.title}
                    </Link>
                    <div className="badges compact-badges">
                      <span className="badge">Tonalitate {song.default_key || "—"}</span>
                      <SourceTags source={source} />
                      <span className="badge">
                        {song.verse_count == null ? "Strofe: —" : `${song.verse_count} strofe`}
                      </span>
                      <SongLyricsTooltip songId={song.song_id} title={song.title} preview={song} />
                    </div>
                    <div className="search-schedule-summary">
                      {song.schedule?.next ? (
                        <p className="planned-warning">
                          {scheduleEventLabel(song.schedule.next)}{" "}
                          <strong>{eventDateTime(song.schedule.next.meeting_date)}</strong>
                          {song.schedule.next.is_backup ? " · backup" : ""}
                        </p>
                      ) : null}
                      {song.schedule?.last ? (
                        <p>
                          {scheduleEventLabel(song.schedule.last)}{" "}
                          <strong>{eventDateTime(song.schedule.last.meeting_date)}</strong>
                        </p>
                      ) : null}
                      <button
                        type="button"
                        className="quiet-button"
                        onClick={() => setCalendar(song)}
                        aria-label={`Calendar și istoric pentru ${song.title}`}
                      >
                        Calendar și istoric
                      </button>
                    </div>
                  </div>
                  <div className="song-pick-actions">
                    <button
                      className="btn btn-compact"
                      type="button"
                      disabled={pending}
                      onClick={() => add(song, false, source)}
                    >
                      Adaugă
                    </button>
                    <button
                      className="btn secondary btn-compact"
                      type="button"
                      disabled={pending}
                      onClick={() => add(song, true, source)}
                    >
                      Backup
                    </button>
                  </div>
                </article>
              ));
            })}
          </div>
        </section>
      ) : null}
      {moment ? <AddMomentModal meetingId={meetingId} onClose={() => setMoment(false)} /> : null}
      {calendar ? (
        <SongScheduleModal
          songId={calendar.song_id}
          title={calendar.title}
          meetingId={meetingId}
          initialMonth={monthOf(
            calendar.schedule?.next?.meeting_date ||
              calendar.schedule?.last?.meeting_date ||
              new Date().toISOString(),
          )}
          onClose={() => setCalendar(null)}
        />
      ) : null}
    </section>
  );
}
