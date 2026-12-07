"use client";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  closeProjection,
  listenForProjection,
  sendProjection,
  useProjectionSession,
  restoreProjectionSession,
} from "@/lib/projection-session";
export function ProjectionController() {
  const session = useProjectionSession();
  const params = useSearchParams();
  const pathname = usePathname();
  const panel = useRef<HTMLElement>(null);
  const visible = !!session && params.get("projection") !== "1";
  useEffect(() => {
    const stop = listenForProjection();
    restoreProjectionSession();
    return stop;
  }, []);
  useEffect(() => {
    if (pathname === "/login") closeProjection();
  }, [pathname]);
  useEffect(() => {
    document.body.classList.toggle("has-projection-controller", visible);
    return () => document.body.classList.remove("has-projection-controller");
  }, [visible]);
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
  }, [visible]);
  if (!session || params.get("projection") === "1") return null;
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
      {session.error ? <p role="status">{session.error}</p> : null}
    </aside>
  );
}
