"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { launchProjection, type ProjectionScreen } from "@/lib/projection-session";
type ScreenChoice = ProjectionScreen & { id: string; label: string; current: boolean };
type ScreenDetails = {
  screens: Array<ProjectionScreen & { label?: string }>;
  currentScreen?: ProjectionScreen;
};
const LAST_SCREEN_KEY = "songapp:last-projection-screen-v89";
export function PresentationLaunchButton({
  href,
  label = "Prezintă",
  className = "btn secondary",
  icon = true,
  shortcutOnly = false,
  localOnTouch = true,
  showPairs = true,
}: {
  href: string;
  label?: string;
  className?: string;
  icon?: boolean;
  shortcutOnly?: boolean;
  localOnTouch?: boolean;
  showPairs?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false),
    [loading, setLoading] = useState(false),
    [screens, setScreens] = useState<ScreenChoice[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, [open]);
  const launch = useCallback(
    (screen?: ProjectionScreen, targetHref = href) => {
      try {
        launchProjection(targetHref, screen);
        if (screen) localStorage.setItem(LAST_SCREEN_KEY, JSON.stringify(screen));
        setOpen(false);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Proiecția nu a putut fi deschisă.");
        setOpen(true);
      }
    },
    [href],
  );
  const inspect = useCallback(async () => {
    setOpen(true);
    setError("");
    setLoading(true);
    setScreens([]);
    try {
      const getDetails = (window as Window & { getScreenDetails?: () => Promise<ScreenDetails> })
        .getScreenDetails;
      if (getDetails) {
        const details = await getDetails.call(window);
        setScreens(
          details.screens.map((screen, index) => ({
            ...screen,
            id: String(index),
            label: screen.label || `Ecran ${index + 1}`,
            current: screen === details.currentScreen,
          })),
        );
      }
    } catch {
      setError(
        "Selectarea automată a ecranului nu este disponibilă. Poți folosi o fereastră separată sau prezentarea pe acest ecran.",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        !["F5", "F6"].includes(event.key) ||
        (event.key === "F6" && !event.shiftKey) ||
        (shortcutOnly && !event.shiftKey) ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.repeat
      )
        return;
      if (!shortcutOnly && event.shiftKey && document.querySelector("[data-projection-shortcuts]")) return;
      if (!shortcutOnly && trigger.current !== document.querySelector("[data-presentation-launch]")) return;
      event.preventDefault();
      const target = new URL(href, window.location.origin);
      if (event.shiftKey) target.searchParams.set("lines", event.key === "F5" ? "2" : "all");
      const targetHref = `${target.pathname}${target.search}`;
      try {
        const saved = JSON.parse(localStorage.getItem(LAST_SCREEN_KEY) || "null") as ProjectionScreen | null;
        if (saved && [saved.left, saved.top, saved.width, saved.height].every(Number.isFinite)) {
          launch(saved, targetHref);
          return;
        }
      } catch {}
      if (event.shiftKey) launch(undefined, targetHref);
      else void inspect();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [launch, inspect, shortcutOnly]);
  return (
    <>
      <button
        hidden={shortcutOnly}
        data-projection-shortcuts={shortcutOnly ? "true" : undefined}
        data-presentation-launch={shortcutOnly ? undefined : "true"}
        ref={trigger}
        type="button"
        title={`${label} — ${/[?&]lines=2(?:&|$)/.test(href) ? "Shift+F5" : "Shift+F6"}`}
        aria-keyshortcuts={/[?&]lines=2(?:&|$)/.test(href) ? "Shift+F5" : "Shift+F6"}
        className={shortcutOnly ? "projection-shortcut-launch" : className}
        onClick={() => {
          if (localOnTouch && window.matchMedia("(pointer: coarse)").matches) {
            window.location.assign(href);
            return;
          }
          void inspect();
        }}
      >
        {icon ? <Icon name="play" size={16} /> : null}
        {label}
      </button>
      {showPairs && !shortcutOnly && label !== "Alt ecran" ? (
        <PresentationLaunchButton
          href={`${href}${href.includes("?") ? "&" : "?"}lines=2`}
          label="Prezentare 2x2"
          className={className}
          icon={icon}
          localOnTouch={localOnTouch}
          showPairs={false}
        />
      ) : null}
      {open ? (
        <dialog
          ref={dialog}
          className="dialog modal-card projection-dialog"
          aria-labelledby="projection-title"
          onCancel={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === dialog.current) setOpen(false);
          }}
        >
          <div className="modal-header">
            <h2 id="projection-title">Unde afișăm versurile?</h2>
            <button className="icon-btn" type="button" aria-label="Închide" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <p>Comenzile rămân pe ecranul sursă. Pe proiector se văd doar textul și indicatorii de slide.</p>
          {loading ? (
            <p role="status">Verific ecranele conectate…</p>
          ) : screens.length ? (
            <div className="projection-screen-list">
              {screens.map((screen) => (
                <button
                  type="button"
                  className="projection-screen"
                  key={screen.id}
                  onClick={() => launch(screen)}
                >
                  <strong>{screen.label}</strong>
                  <small>
                    {screen.current ? "Ecran curent" : "Ecran disponibil"} · {screen.width}×{screen.height}
                  </small>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted small">
              Pe un singur ecran, inclusiv pe telefon, deschide prezentarea în acest tab pentru navigare
              înainte și înapoi.
            </p>
          )}
          {error ? (
            <p role="alert" className="error">
              {error}
            </p>
          ) : null}
          <div className="inline-form modal-actions">
            <button className="btn" type="button" onClick={() => launch()}>
              Deschide proiecția separată
            </button>
            <a className="btn secondary" href={href}>
              Deschide în acest tab
            </a>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
