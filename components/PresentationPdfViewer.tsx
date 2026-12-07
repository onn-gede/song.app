"use client";
import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useProjectionOutput } from "./useProjectionOutput";
import { PresentationLaunchButton } from "./PresentationLaunchButton";
import { sendProjection, useProjectionSession } from "@/lib/projection-session";
export function PresentationPdfViewer({
  url,
  title,
  projectionMode = false,
  controlChannel,
  frameHref,
}: {
  url: string;
  title: string;
  projectionMode?: boolean;
  controlChannel?: string;
  frameHref?: string;
}) {
  const host = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null),
    [page, setPage] = useState(1),
    [size, setSize] = useState({ width: 800, height: 500 }),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  const [flash, setFlash] = useState(false),
    [fontScale, setFontScale] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);
  const session = useProjectionSession();
  const ownsProjection = !projectionMode && session?.href === frameHref;
  useEffect(() => {
    if (ownsProjection && session) setPage(session.index + 1);
  }, [ownsProjection, session]);
  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === host.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const go = useCallback(
    (next: number) => {
      const value = Math.max(1, Math.min(doc?.numPages || 1, next));
      setPage(value);
      if (ownsProjection) sendProjection("go", value - 1);
    },
    [doc, ownsProjection],
  );
  const touch = useRef<{ x: number; y: number } | null>(null);
  const setIndex = useCallback(
    (value: SetStateAction<number>) =>
      setPage((page) => (typeof value === "function" ? value(page - 1) : value) + 1),
    [],
  );
  useProjectionOutput({
    enabled: projectionMode,
    channel: controlChannel,
    index: page - 1,
    total: doc?.numPages || 0,
    title,
    flash,
    setIndex,
    setFlash,
    setFontScale,
    shell: host,
  });
  useEffect(() => {
    let active = true;
    let loading: ReturnType<(typeof import("pdfjs-dist"))["getDocument"]> | undefined;
    setError("");
    setBusy(true);
    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/build/pdf.min.mjs");
        if (!active) return;
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker-5.4.296.min.mjs";
        loading = pdfjs.getDocument({ url, disableRange: true, disableStream: true, isEvalSupported: false });
        const next = await loading.promise;
        if (active) {
          setDoc(next);
          setPage(1);
        } else await next.destroy();
      } catch (e) {
        if (active) {
          setError("Nu am putut deschide PDF-ul. Reîncarcă pagina sau descarcă PPT-ul.");
          setBusy(false);
        }
      }
    })();
    return () => {
      active = false;
      void loading?.destroy();
    };
  }, [url]);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      setSize({ width: Math.max(160, rect.width - 24), height: Math.max(160, rect.height - 24) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!doc || !canvas.current) return;
    let active = true;
    let render: RenderTask | undefined;
    setBusy(true);
    setError("");
    void (async () => {
      try {
        const pdfPage = await doc.getPage(page);
        if (!active || !canvas.current) return;
        const initial = pdfPage.getViewport({ scale: 1 });
        const scale = (Math.min(size.width / initial.width, size.height / initial.height) * fontScale) / 100;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: scale * ratio });
        const element = canvas.current;
        element.width = Math.floor(viewport.width);
        element.height = Math.floor(viewport.height);
        element.style.width = `${viewport.width / ratio}px`;
        element.style.height = `${viewport.height / ratio}px`;
        render = pdfPage.render({ canvas: element, viewport });
        await render.promise;
        if (active) setBusy(false);
      } catch (e) {
        if (active && (e as Error).name !== "RenderingCancelledException") {
          setError("Slide-ul nu poate fi afișat. Reîncarcă prezentarea.");
          setBusy(false);
        }
      }
    })();
    return () => {
      active = false;
      render?.cancel();
    };
  }, [doc, page, size, fontScale]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && projectionMode) {
        e.preventDefault();
        window.close();
        return;
      }
      if ((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (!doc) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        go(page + 1);
      }
      if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        go(page - 1);
      }
      if (e.key === "Home") {
        e.preventDefault();
        go(1);
      }
      if (e.key === "End") {
        e.preventDefault();
        go(doc.numPages);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [doc, projectionMode, page, go]);
  return (
    <div className={`pdf-slide-viewer${projectionMode ? " pdf-projection-output" : ""}`} ref={host}>
      {!projectionMode ? (
        <div className="pdf-slide-toolbar">
          <span>{title}</span>
          <div className="inline-form">
            <button
              className="btn secondary btn-compact"
              disabled={!doc || page === 1}
              type="button"
              aria-label="Slide anterior"
              onClick={() => go(page - 1)}
            >
              ←
            </button>
            <span aria-live="polite">{doc ? `${page} / ${doc.numPages}` : "Se deschide…"}</span>
            <button
              className="btn secondary btn-compact"
              disabled={!doc || page === doc.numPages}
              type="button"
              aria-label="Slide următor"
              onClick={() => go(page + 1)}
            >
              →
            </button>
            <button
              className="btn secondary btn-compact"
              type="button"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else
                  void host.current
                    ?.requestFullscreen?.()
                    .catch(() => setError("Ecranul complet nu este disponibil în acest browser."));
              }}
            >
              Ecran complet
            </button>
            {frameHref ? (
              <PresentationLaunchButton href={frameHref} label="Alt ecran" localOnTouch={false} />
            ) : null}
          </div>
        </div>
      ) : null}
      <div
        className="pdf-slide-stage"
        ref={stage}
        onPointerDown={(e) => {
          if (e.pointerType === "touch") touch.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start || !doc) return;
          const dx = e.clientX - start.x,
            dy = e.clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(page + (dx < 0 ? 1 : -1));
        }}
      >
        {busy && !error ? (
          <span className="pdf-slide-loading" role="status">
            Se încarcă slide-ul…
          </span>
        ) : null}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <canvas
          ref={canvas}
          aria-label={`Slide ${page} · ${title}`}
          style={{ visibility: busy || !!error ? "hidden" : "visible" }}
        />
      </div>
      {projectionMode || fullscreen ? (
        <div className="pdf-output-indicators presentation-indicators">
          <span>{doc ? `${page} / ${doc.numPages}` : "…"}</span>
          <div className="presentation-dots">
            {Array.from({ length: Math.min(doc?.numPages || 0, 20) }, (_, index) => (
              <span key={index} className={index === Math.min(page - 1, 19) ? "active" : ""} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
