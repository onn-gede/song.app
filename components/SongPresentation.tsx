"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PresentationSlide } from "@/lib/presentation";
import { pairPresentationSlides } from "@/lib/presentation";
import { sendProjection, useProjectionSession } from "@/lib/projection-session";
import { PresentationLaunchButton } from "./PresentationLaunchButton";
import { usePresentationFont } from "./usePresentationFont";
import { useProjectionOutput } from "./useProjectionOutput";
import { usePresentationUpdates } from "./usePresentationUpdates";
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
export function SongPresentation({
  songId,
  title,
  slides,
  fallbackLyrics,
  returnHref,
  live = false,
  projectionMode = false,
  controlChannel,
  versionUrl,
  initialVersion = "",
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
  versionUrl?: string;
  initialVersion?: string;
}) {
  const router = useRouter(),
    pathname = usePathname(),
    params = useSearchParams(),
    session = useProjectionSession();
  const shell = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    previousContent = useRef<string | null>(null),
    touch = useRef<{ x: number; y: number } | null>(null),
    ignoreClick = useRef(false);
  const [index, setIndex] = useState(0),
    [ready, setReady] = useState(false),
    [fontScale, setFontScale] = useState(100),
    [flash, setFlash] = useState(false),
    [fullscreen, setFullscreen] = useState(false),
    [error, setError] = useState("");
  const exitHref = returnHref || `/songs/${songId}`;
  const paired = params.get("lines") === "2";
  const prepared = useMemo(() => {
    const items = slides.filter((slide) => slide.content.trim());
    const sections = items.length
      ? items
      : (fallbackLyrics || "")
          .split(/\n\s*\n/)
          .filter((text) => text.trim())
          .map((content, index) => ({ id: `fallback-${index}`, label: `Slide ${index + 1}`, content }));
    return paired ? pairPresentationSlides(sections) : sections;
  }, [slides, fallbackLyrics, paired]);
  const contents = useMemo(
    () =>
      prepared.length
        ? prepared.map((slide) =>
            slide.content
              .trim()
              .split(/\r?\n/)
              .map((line) => line.trim())
              .join("\n"),
          )
        : ["Nu există versuri pentru prezentare."],
    [prepared],
  );
  const signature = JSON.stringify(contents);
  const font = usePresentationFont(stage, contents);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!projectionMode || !stage.current) return;
    const el = stage.current;
    const resize = () => setPreviewSize({ width: el.clientWidth, height: el.clientHeight });
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => observer.disconnect();
  }, [projectionMode]);
  const previewLayout = useMemo(
    () => ({ ...previewSize, fontSize: font ? Math.max(1, Math.floor((font * fontScale) / 100)) : 24 }),
    [previewSize, font, fontScale],
  );

  const query = new URLSearchParams(params.toString());
  query.delete("projection");
  query.delete("channel");
  const href = `${pathname}${query.size ? `?${query}` : ""}`;
  const ownsProjection = !projectionMode && session?.href === href;
  const currentIndex = clamp(index, 0, Math.max(0, prepared.length - 1));
  const output = projectionMode || fullscreen;
  useEffect(() => {
    if (!projectionMode) {
      const saved = window.location.hash.match(/^#slide-(\d+)$/);
      if (saved) setIndex(clamp(Number(saved[1]) - 1, 0, Math.max(0, prepared.length - 1)));
    }
    setReady(true);
  }, [projectionMode, prepared.length]);
  useEffect(() => {
    if (!ready || projectionMode) return;
    const url = new URL(window.location.href);
    url.hash = `slide-${currentIndex + 1}`;
    window.history.replaceState(window.history.state, "", url);
  }, [currentIndex, ready, projectionMode]);
  usePresentationUpdates(songId, live, versionUrl, initialVersion);
  useProjectionOutput({
    enabled: projectionMode,
    channel: controlChannel,
    index: currentIndex,
    previewText: contents[currentIndex] || "",
    previewLayout,
    total: prepared.length,
    title,
    flash,
    setIndex,
    setFlash,
    setFontScale,
    shell,
  });
  useEffect(() => {
    setIndex((value) => clamp(value, 0, Math.max(0, prepared.length - 1)));
  }, [prepared.length]);
  useEffect(() => {
    if (previousContent.current !== null && previousContent.current !== signature) setFlash(true);
    previousContent.current = signature;
  }, [signature]);
  useEffect(() => {
    if (ownsProjection && session) setIndex(session.index);
  }, [ownsProjection, session]);
  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === shell.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("songapp:presentation-font-scale-v115"));
      if (saved >= 60 && saved <= 100) setFontScale(saved);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("songapp:presentation-font-scale-v115", String(fontScale));
    } catch {}
  }, [fontScale]);
  const go = useCallback(
    (next: number) => {
      const value = clamp(next, 0, Math.max(0, prepared.length - 1));
      setIndex(value);
      if (ownsProjection) sendProjection("go", value);
    },
    [prepared.length, ownsProjection],
  );
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input,textarea,select,[contenteditable=true],dialog[open]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        if (projectionMode) {
          window.close();
          return;
        }
        if (document.fullscreenElement) {
          void document.exitFullscreen();
          return;
        }
        router.push(exitHref);
        return;
      }
      if (target?.closest("button,a,summary") && ["Enter", " "].includes(event.key)) return;
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(event.key)) {
        event.preventDefault();
        go(currentIndex + 1);
      }
      if (["ArrowLeft", "PageUp", "Backspace"].includes(event.key)) {
        event.preventDefault();
        go(currentIndex - 1);
      }
      if (event.key === "Home") {
        event.preventDefault();
        go(0);
      }
      if (event.key === "End") {
        event.preventDefault();
        go(prepared.length - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentIndex, prepared.length, go, projectionMode, router, exitHref]);
  async function full() {
    try {
      if (!shell.current?.requestFullscreen) throw Error();
      await shell.current.requestFullscreen();
    } catch {
      setError("Ecranul complet nu este disponibil în acest browser. Navigarea rămâne disponibilă aici.");
    }
  }
  const start = Math.max(0, Math.min(currentIndex - 9, prepared.length - 20));
  const visible = prepared.slice(start, start + 20);
  return (
    <div
      ref={shell}
      className={`presentation-shell presentation-v115${output ? " presentation-output-mode" : ""}${projectionMode ? " presentation-projection-output" : ""}`}
    >
      {!output ? (
        <header className="presentation-source-bar">
          <Link className="presentation-link" href={exitHref} aria-label="Ieși din prezentare">
            ← Înapoi
          </Link>
          <strong>{title}</strong>
          <div className="presentation-source-options">
            <Link
              className="presentation-link"
              title={paired ? "Prezentare — Shift+F5" : "Prezentare 2x2 — Shift+F6"}
              aria-keyshortcuts={paired ? "Shift+F5" : "Shift+F6"}
              href={`${pathname}?${new URLSearchParams({ ...Object.fromEntries(query), lines: paired ? "all" : "2" })}`}
            >
              {paired ? "Prezentare" : "Prezentare 2x2"}
            </Link>
            <PresentationLaunchButton href={href} label="Alt ecran" localOnTouch={false} />
            <button type="button" onClick={() => void full()}>
              Ecran complet
            </button>
            <button
              type="button"
              onClick={() => setFontScale((value) => Math.max(60, value - 5))}
              aria-label="Micșorează textul"
            >
              A−
            </button>
            <button
              type="button"
              onClick={() => setFontScale((value) => Math.min(100, value + 5))}
              aria-label="Mărește textul"
            >
              A+
            </button>
          </div>
          {flash ? (
            <button
              type="button"
              className="projection-ack"
              onClick={() => {
                setFlash(false);
                if (ownsProjection) sendProjection("ack");
              }}
            >
              Versuri actualizate · Am văzut
            </button>
          ) : null}
          {error ? <p role="status">{error}</p> : null}
        </header>
      ) : null}
      <main
        className="presentation-stage"
        onPointerDown={(e) => {
          if (e.pointerType === "touch") {
            touch.current = { x: e.clientX, y: e.clientY };
            ignoreClick.current = false;
          }
        }}
        onPointerUp={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const dx = e.clientX - start.x,
            dy = e.clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            ignoreClick.current = true;
            go(currentIndex + (dx < 0 ? 1 : -1));
          }
        }}
        onClick={(e) => {
          if (ignoreClick.current) {
            ignoreClick.current = false;
            return;
          }
          const rect = e.currentTarget.getBoundingClientRect();
          go(currentIndex + (e.clientX - rect.left < rect.width * 0.35 ? -1 : 1));
        }}
      >
        <div ref={stage} className="presentation-text-area">
          <div
            className="presentation-lyrics"
            data-font-size={font}
            style={{ fontSize: `${font ? Math.max(1, Math.floor((font * fontScale) / 100)) : 24}px` }}
          >
            {contents[currentIndex] || "Nu există versuri pentru prezentare."}
          </div>
        </div>
      </main>
      <footer className="presentation-source-nav">
        {!output ? (
          <button
            type="button"
            aria-label="Slide anterior"
            disabled={!ready || currentIndex === 0}
            onClick={() => go(currentIndex - 1)}
          >
            ← Înapoi
          </button>
        ) : null}
        <div className="presentation-indicators" aria-label="Slide-uri">
          <span className="presentation-page-number" aria-live={output ? "off" : "polite"}>
            {prepared.length ? currentIndex + 1 : 0} / {prepared.length}
          </span>
          <div className="presentation-dots">
            {visible.map((slide, i) =>
              output ? (
                <span
                  key={slide.id}
                  className={start + i === currentIndex ? "active" : ""}
                  aria-label={`Slide ${start + i + 1}${start + i === currentIndex ? ", curent" : ""}`}
                />
              ) : (
                <button
                  type="button"
                  key={slide.id}
                  aria-label={`Mergi la slide ${start + i + 1}`}
                  aria-current={start + i === currentIndex ? "step" : undefined}
                  className={start + i === currentIndex ? "active" : ""}
                  onClick={() => go(start + i)}
                />
              ),
            )}
          </div>
        </div>
        {!output ? (
          <button
            type="button"
            aria-label="Slide următor"
            disabled={!ready || currentIndex >= prepared.length - 1}
            onClick={() => go(currentIndex + 1)}
          >
            Înainte →
          </button>
        ) : null}
      </footer>
    </div>
  );
}
