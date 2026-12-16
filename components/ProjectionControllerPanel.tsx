"use client";
import { useEffect, useRef, useState } from "react";
import { closeProjection, sendProjection, type ProjectionSession } from "@/lib/projection-session";
function ProjectionLyricsPreview({ session }: { session: ProjectionSession }) {
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const layout = session.previewLayout;
  return (
    <section className="projection-preview" aria-label="Previzualizare proiecție">
      <div
        className="projection-preview-stage"
        ref={stage}
        style={{ aspectRatio: layout ? `${layout.width} / ${layout.height}` : "16 / 9" }}
      >
        {layout ? (
          <div
            className="projection-preview-canvas"
            style={{
              width: layout.width,
              height: layout.height,
              transform: `scale(${width / layout.width})`,
            }}
          >
            <div className="projection-preview-text" style={{ fontSize: layout.fontSize }}>
              {session.previewText}
            </div>
          </div>
        ) : (
          <div className="projection-preview-text">{session.previewText}</div>
        )}
      </div>
      <span className="projection-preview-count" aria-label="Slide proiectat">
        {session.index + 1} / {session.total}
      </span>
    </section>
  );
}
export function ProjectionControllerPanel({ session }: { session: ProjectionSession }) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        !["ArrowLeft", "ArrowRight", "Escape"].includes(e.key)
      )
        return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeProjection();
        return;
      }
      if (
        (e.target as HTMLElement | null)?.closest(
          'input,textarea,select,[contenteditable],[role="textbox"],dialog[open]',
        )
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      sendProjection(e.key === "ArrowRight" ? "next" : "previous");
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      document.body.style.setProperty(
        "--projection-controller-height",
        `${element.getBoundingClientRect().height + 12}px`,
      ),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      document.body.style.removeProperty("--projection-controller-height");
    };
  }, []);
  return (
    <aside
      ref={panel}
      className="projection-controller projection-controller-v115"
      aria-label="Control proiecție"
    >
      {session.previewText ? <ProjectionLyricsPreview session={session} /> : null}
      <div className="projection-controller-body">
        <div>
          <span className="live-indicator">Comenzi pe acest ecran · proiecție separată</span>
          <strong>
            {session.total
              ? `${session.index + 1} / ${session.total}`
              : session.ready
                ? "Fără slide-uri"
                : "Se conectează…"}
          </strong>
          <span className="projection-controller-title">{session.title}</span>
        </div>
        <div className="projection-controller-actions">
          {session.flash ? (
            <button type="button" className="projection-ack" onClick={() => sendProjection("ack")}>
              Versuri actualizate · Am văzut
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Primul slide proiectat"
            disabled={!session.total || session.index === 0}
            onClick={() => sendProjection("first")}
          >
            |←
          </button>
          <button
            type="button"
            disabled={!session.total || session.index === 0}
            onClick={() => sendProjection("previous")}
          >
            ← Înapoi
          </button>
          <button
            type="button"
            disabled={!session.total || session.index >= session.total - 1}
            onClick={() => sendProjection("next")}
          >
            Înainte →
          </button>
          <button
            type="button"
            aria-label="Ultimul slide proiectat"
            disabled={!session.total || session.index >= session.total - 1}
            onClick={() => sendProjection("last")}
          >
            →|
          </button>
          <button
            type="button"
            aria-label="Micșorează textul proiectat"
            onClick={() => sendProjection("smaller")}
          >
            A−
          </button>
          <button
            type="button"
            aria-label="Mărește textul proiectat"
            onClick={() => sendProjection("larger")}
          >
            A+
          </button>
          <button type="button" onClick={() => sendProjection("fullscreen")}>
            Ecran complet
          </button>
          <button type="button" className="projection-close" onClick={closeProjection}>
            Închide proiecția
          </button>
        </div>
        <small role="status">
          {session.fullscreen ? "Fullscreen confirmat · fără bare de browser" : "Fullscreen încă neconfirmat"}
        </small>
        {session.error ? (
          <div role="alert">
            <p>{session.error}</p>
            <a href="/projection-setup">Deschide asistentul de configurare</a>
            <p>Fără configurare: activează fereastra proiectată și apasă F11.</p>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
