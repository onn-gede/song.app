"use client";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createPortal } from "react-dom";
import { saveSongLyricsFormAction, type LyricsSaveResult } from "@/features/songs/server/lyrics";
export function LyricsSaveForm({
  children,
  action = saveSongLyricsFormAction,
  mobileReturnHref,
}: {
  children: ReactNode;
  action?: (data: FormData) => Promise<LyricsSaveResult>;
  mobileReturnHref?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const locked = useRef(false);
  const router = useRouter();
  return (
    <form
      id="song-lyrics-form"
      className={`lyrics-save-form${mobileReturnHref ? " has-mobile-dock" : ""}`}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        if (locked.current) return;
        const data = new FormData(event.currentTarget);
        locked.current = true;
        setError("");
        start(async () => {
          try {
            const result = await action(data);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.push(result.destination);
          } catch {
            setError(
              "Conexiunea a fost întreruptă. Textul tău este păstrat; verifică versiunea salvată înainte de reîncercare.",
            );
          } finally {
            locked.current = false;
          }
        });
      }}
    >
      {error ? (
        <p className="error lyrics-save-error" role="alert">
          {error}
        </p>
      ) : null}
      {pending ? (
        <p className="small muted" role="status">
          Se salvează versurile…
        </p>
      ) : null}
      <fieldset
        disabled={pending}
        className="save-form-fields grid review-layout"
        style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
      >
        {children}
      </fieldset>
      {mobileReturnHref && mounted
        ? createPortal(
            <footer className="lyrics-mobile-dock">
              <button type="submit" form="song-lyrics-form" className="btn" disabled={pending}>
                {pending ? "Se salvează…" : "Salvează versurile"}
              </button>
              <Link className="btn secondary" href={mobileReturnHref}>
                ← Înapoi
              </Link>
            </footer>,
            document.body,
          )
        : null}
    </form>
  );
}
