"use client";

import { collectionStyle } from "@/lib/collection-colors";
import { SourceTags } from "./SourceTags";
import { useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { PresentationSlide } from "@/lib/presentation";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function splitFallbackLyrics(lyricsText: string | null | undefined, lyricsOnly = false): PresentationSlide[] {
  const chunks = String(lyricsText || "")
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  return chunks.map((content, index) => ({
    id: `fallback-${index}`,
    label: `Slide ${index + 1}`,
    content,
    lyricsOnly,
  }));
}

function normalizeLines(content: string) {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function calculateAutoScale(lines: string[]) {
  const lineCount = Math.max(1, lines.length);
  const longestLine = Math.max(1, ...lines.map((line) => line.length));
  const byLines = lineCount <= 6 ? 1 : 6 / lineCount;
  const byLength = longestLine <= 34 ? 1 : 34 / longestLine;
  return clamp(Math.min(byLines, byLength), 0.52, 1);
}

export function SongPresentation({
  songId,
  title,
  slides,
  fallbackLyrics,
  returnHref,
  defaultKey,
  live = false,
  programKind,
  lyricsOnly = false,
  projectionMode = false,
  controlChannel,
}: {
  songId: string;
  title: string;
  slides: PresentationSlide[];
  fallbackLyrics?: string | null;
  returnHref?: string;
  defaultKey?: string | null;
  live?: boolean;
  programKind?: string;
  lyricsOnly?: boolean;
  projectionMode?: boolean;
  controlChannel?: string;
}) {
  const router = useRouter();
  const shell = useRef<HTMLDivElement>(null);
  const exitHref = returnHref || `/songs/${songId}`;
  const allSlides = useMemo(() => {
    const prepared = slides
      .map((slide) => ({
        ...slide,
        content: slide.content.trim(),
        label: slide.label?.trim() || "Slide",
      }))
      .filter((slide) => slide.content.length > 0);
    return prepared.length > 0 ? prepared : splitFallbackLyrics(fallbackLyrics, lyricsOnly);
  }, [slides, fallbackLyrics, lyricsOnly]);

  const [index, setIndex] = useState(0);
  useEffect(() => {
    setIndex((value) => clamp(value, 0, Math.max(0, allSlides.length - 1)));
  }, [allSlides.length]);
  const [fontScale, setFontScale] = useState(105);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [flash, setFlash] = useState(false);
  const previousSlides = useRef<string | null>(null);
  const projectionChannel = useRef<BroadcastChannel | null>(null);
  const contentVersion = JSON.stringify(allSlides);
  useEffect(() => {
    if (previousSlides.current !== null && previousSlides.current !== contentVersion) setFlash(true);
    previousSlides.current = contentVersion;
  }, [contentVersion]);
  useEffect(() => {
    let timer: number | undefined;
    const receive = (message: { type?: string; songId?: string }) => {
      if (message?.type !== "lyrics-saved" || (!live && message.songId !== songId)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => router.refresh(), 80);
    };
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel("songapp-song-updates");
      channel.onmessage = (event) => receive(event.data);
    } catch {}
    const storage = (event: StorageEvent) => {
      if (event.key !== "songapp:lyrics-saved" || !event.newValue) return;
      try {
        receive(JSON.parse(event.newValue));
      } catch {}
    };
    window.addEventListener("storage", storage);
    return () => {
      window.clearTimeout(timer);
      channel?.close();
      window.removeEventListener("storage", storage);
    };
  }, [songId, live, router]);
  useEffect(() => {
    if (!live) return;
    const update = () => {
      if (!document.hidden) router.refresh();
    };
    const timer = setInterval(update, 15000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [live, router]);
  const current = allSlides[Math.min(index, Math.max(0, allSlides.length - 1))];
  const musicalKey = current?.musicalKey !== undefined ? current.musicalKey : defaultKey;
  const currentLines = useMemo(() => normalizeLines(current?.content || ""), [current?.content]);
  const autoScale = useMemo(() => calculateAutoScale(currentLines), [currentLines]);
  const combinedScale = autoScale * (fontScale / 100);
  const canGoPrev = index > 0;
  const canGoNext = index < allSlides.length - 1;

  useEffect(() => {
    if (!projectionMode || !controlChannel) return;
    const handle = (message: any) => {
      if (!message || message.channel !== controlChannel) return;
      if (message.type === "previous")
        setIndex((value) => clamp(value - 1, 0, Math.max(0, allSlides.length - 1)));
      if (message.type === "next")
        setIndex((value) => clamp(value + 1, 0, Math.max(0, allSlides.length - 1)));
      if (message.type === "first") setIndex(0);
      if (message.type === "last") setIndex(Math.max(0, allSlides.length - 1));
      if (message.type === "smaller") setFontScale((value) => clamp(value - 5, 70, 135));
      if (message.type === "larger") setFontScale((value) => clamp(value + 5, 70, 135));
      if (message.type === "ack") setFlash(false);
      if (message.type === "close") window.close();
    };
    const broadcast =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(`songapp-projection-${controlChannel}`)
        : null;
    if (broadcast) broadcast.onmessage = (event) => handle(event.data);
    projectionChannel.current = broadcast;
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.data?.source === "songapp-projection")
        handle(event.data);
    };
    const onUnload = () => {
      const message = { source: "songapp-projection", channel: controlChannel, type: "closed" };
      broadcast?.postMessage(message);
      try {
        window.opener?.postMessage(message, window.location.origin);
      } catch {}
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("beforeunload", onUnload);
      broadcast?.close();
      if (projectionChannel.current === broadcast) projectionChannel.current = null;
    };
  }, [projectionMode, controlChannel, allSlides.length]);

  useEffect(() => {
    if (!projectionMode || !controlChannel) return;
    const message = {
      source: "songapp-projection",
      channel: controlChannel,
      type: "state",
      index,
      total: allSlides.length,
      flash,
    };
    projectionChannel.current?.postMessage(message);
    try {
      window.opener?.postMessage(message, window.location.origin);
    } catch {}
  }, [projectionMode, controlChannel, index, allSlides.length, flash]);

  useEffect(() => {
    const saved = window.localStorage.getItem("songapp:presentation-font-scale-v83");
    if (saved) setFontScale(clamp(Number(saved) || 105, 70, 135));
  }, []);

  useEffect(() => {
    window.localStorage.setItem("songapp:presentation-font-scale-v83", String(fontScale));
  }, [fontScale]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (projectionMode) {
          const message = { source: "songapp-projection", channel: controlChannel, type: "closed" };
          projectionChannel.current?.postMessage(message);
          try {
            window.opener?.postMessage(message, window.location.origin);
          } catch {}
          window.close();
          return;
        }
        router.push(exitHref);
        return;
      }
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(event.key)) {
        event.preventDefault();
        setIndex((value) => clamp(value + 1, 0, Math.max(0, allSlides.length - 1)));
      }
      if (["ArrowLeft", "PageUp", "Backspace"].includes(event.key)) {
        event.preventDefault();
        setIndex((value) => clamp(value - 1, 0, Math.max(0, allSlides.length - 1)));
      }
      if (event.key === "Home") setIndex(0);
      if (event.key === "End") setIndex(Math.max(0, allSlides.length - 1));
      if ((event.ctrlKey || event.metaKey) && ["+", "="].includes(event.key)) {
        event.preventDefault();
        setFontScale((value) => clamp(value + 5, 70, 135));
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "-") {
        event.preventDefault();
        setFontScale((value) => clamp(value - 5, 70, 135));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allSlides.length, router, exitHref, projectionMode, controlChannel]);

  if (allSlides.length === 0) {
    return (
      <div className="presentation-shell">
        <div className="presentation-empty">
          <h1>{title}</h1>
          <p>Nu există elemente pentru prezentare.</p>
          {!projectionMode ? (
            <Link className="presentation-link" href={exitHref}>
              Înapoi
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`presentation-shell${lyricsOnly ? " presentation-song-mode" : ""}${controlsVisible ? " presentation-controls-visible" : ""}${projectionMode ? " presentation-projection-output" : ""}`}
      ref={shell}
    >
      {!projectionMode ? (
        <>
          <Link className="presentation-mobile-exit" href={exitHref} aria-label="Ieși din prezentare">
            Ieșire
          </Link>
          <button
            className="presentation-fullscreen-reveal"
            type="button"
            aria-label="Arată comenzile prezentării"
            onClick={() => setControlsVisible((value) => !value)}
          />
          <header className="presentation-topbar">
            <div>
              <div className="presentation-eyebrow">
                {programKind === "rehearsal" ? "Repetiție · prezentare" : "Prezentare"}
              </div>
              <strong>{title}</strong>
            </div>
            <div className="presentation-actions">
              {flash ? (
                <button
                  className="presentation-mini-button presentation-acknowledge"
                  type="button"
                  onClick={() => setFlash(false)}
                >
                  Am văzut
                </button>
              ) : null}
              <span>
                {index + 1} / {allSlides.length}
              </span>
              <button
                className="presentation-mini-button"
                type="button"
                onClick={() => setFontScale((value) => clamp(value - 5, 70, 135))}
              >
                A−
              </button>
              <span className="presentation-scale">{fontScale}%</span>
              <button
                className="presentation-mini-button"
                type="button"
                onClick={() => setFontScale((value) => clamp(value + 5, 70, 135))}
              >
                A+
              </button>
              <button className="presentation-mini-button" type="button" onClick={() => setFontScale(105)}>
                Reset
              </button>
              <button
                className="presentation-mini-button"
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) void document.exitFullscreen();
                  else void shell.current?.requestFullscreen?.();
                }}
              >
                Ecran complet
              </button>
              <Link className="presentation-link" href={exitHref}>
                Ieșire
              </Link>
            </div>
          </header>
        </>
      ) : null}

      <main
        className={"presentation-slide" + (flash ? " recent-program-change" : "")}
        onClick={() => setIndex((value) => clamp(value + 1, 0, allSlides.length - 1))}
      >
        {!current.lyricsOnly ? (
          <div
            className="presentation-slide-heading"
            style={
              current.source ? collectionStyle(current.source) : { color: current.momentColor || undefined }
            }
          >
            <div
              className="presentation-label"
              style={{ color: current.source ? "var(--collection-ink)" : current.momentColor || undefined }}
            >
              {current.label}
            </div>
            {current.source ? <SourceTags source={current.source} /> : null}
            {current.isCongregational ? (
              <span className="badge congregational-tag">Cântare în comun</span>
            ) : null}
            {current.verseCount !== undefined ? (
              <span className="badge">Strofe: {current.verseCount ?? "—"}</span>
            ) : null}
            {current.structure ? (
              <span className="badge" title="Structura cântării">
                {current.structure}
              </span>
            ) : null}
            {musicalKey !== undefined ? (
              <span className="presentation-musical-key" aria-label="Tonalitatea cântării">
                Tonalitate {musicalKey || "—"}
              </span>
            ) : null}
          </div>
        ) : null}
        <div
          className="presentation-lyrics"
          style={{
            fontSize: `clamp(30px, ${(6.35 * combinedScale).toFixed(2)}vw, ${(104 * combinedScale).toFixed(0)}px)`,
            lineHeight: currentLines.length > 7 ? 1.16 : 1.2,
          }}
        >
          {currentLines.map((line, lineIndex) => (
            <div className="presentation-line" key={`${current.id}-line-${lineIndex}`}>
              {line}
            </div>
          ))}
        </div>
      </main>

      {!projectionMode ? (
        <footer className="presentation-footer">
          <button
            type="button"
            onClick={() => setIndex((value) => clamp(value - 1, 0, allSlides.length - 1))}
            disabled={!canGoPrev}
          >
            ← Înapoi
          </button>
          <div className="presentation-dots" aria-label="Slide-uri">
            {allSlides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Mergi la ${slide.label}`}
                className={slideIndex === index ? "active" : ""}
                onClick={() => setIndex(slideIndex)}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIndex((value) => clamp(value + 1, 0, allSlides.length - 1))}
            disabled={!canGoNext}
          >
            Înainte →
          </button>
          <span className="presentation-hint">ESC ieșire · Ctrl +/- mărime text</span>
        </footer>
      ) : null}
    </div>
  );
}
