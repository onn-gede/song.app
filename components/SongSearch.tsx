"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AddSongToMeeting } from "./AddSongToMeeting";
import { RecentUsageIcon } from "@/components/RecentUsageIcon";
import { searchSongsWithUsageAction } from "@/features/meetings/server/actions";
import type { RecentUsage, SongSearchResult } from "@/features/meetings/types";

export function SongSearch({
  autofocus = false,
  canAdd = true,
  initialRecent,
}: {
  autofocus?: boolean;
  canAdd?: boolean;
  initialRecent?: Record<string, RecentUsage>;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SongSearchResult[]>([]);
  const [recent, setRecent] = useState<Record<string, RecentUsage>>(initialRecent || {});
  const [loading, setLoading] = useState(false);
  const [composing, setComposing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    let cancelled = false;

    if (composing) {
      setLoading(false);
      return;
    }

    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const handle = window.setTimeout(async () => {
      try {
        const data = await searchSongsWithUsageAction(trimmed, 25, initialRecent === undefined);
        if (!cancelled) {
          setResults(data.songs);
          if (data.recent) setRecent(data.recent);
        }
      } catch (error) {
        if (!cancelled) {
          setError(error instanceof Error ? error.message : "Căutarea a eșuat.");
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [query, initialRecent, composing]);

  const helper = useMemo(() => {
    if (query.trim().length < 2) return "Caută după titlu, versuri, cuvinte fără diacritice sau număr.";
    if (loading) return "Se caută...";
    return `${results.length} rezultate`;
  }, [loading, query, results.length]);

  return (
    <section className="card grid">
      <input
        aria-label="Caută în biblioteca de cântări"
        className="input big-search"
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
        placeholder="Caută o cântare... ex: 352, Isus, har, cruce, furtuni"
        autoFocus={autofocus}
      />
      <div className="muted small" role="status" aria-live="polite">
        {helper}
      </div>

      {error ? <p className="error">{error}</p> : null}

      <div className="list compact-list">
        {results.map((song) => {
          const usage = recent[song.song_id];
          return (
            <div className="row compact-row" key={song.song_id}>
              <div className="row-main">
                <Link href={`/songs/${song.song_id}`} className="row-title">
                  {song.title}
                </Link>
                <div className="badges compact-badges">
                  {song.matched_source ? <span className="badge">{song.matched_source}</span> : null}
                  {song.default_key ? <span className="badge">Tonalitate: {song.default_key}</span> : null}
                  {song.bpm ? <span className="badge">{song.bpm} BPM</span> : null}
                  {usage ? <RecentUsageIcon usage={usage} /> : null}
                </div>
              </div>
              {canAdd ? <AddSongToMeeting songId={song.song_id} songTitle={song.title} /> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
