"use client";
import { useEffect, useRef } from "react";
import { closeProjection, sendProjection, type ProjectionSession } from "@/lib/projection-session";
export function ProjectionControllerPanel({ session }: { session: ProjectionSession }) {
  const panel = useRef<HTMLElement>(null);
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
        <button type="button" aria-label="Mărește textul proiectat" onClick={() => sendProjection("larger")}>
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
    </aside>
  );
}
