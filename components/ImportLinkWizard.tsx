"use client";
import { NotebookField } from "./CollectionImportFields";
import { isChoirCollection } from "@/lib/notebooks";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import {
  previewSongLinkAction,
  saveSongLinkAction,
  type LinkImportPreview,
} from "@/app/(app)/import/link-actions";
import { YouTubeSuggestion } from "./YouTubeSuggestion";
import { isYouthCollection } from "@/lib/youtube-suggestions";
import { ImportSectionEditor } from "./ImportSectionEditor";
import {
  lyricsFromStructuredSections,
  structureFromSections,
  type StructuredSongSection,
} from "@/lib/section-editor";

type Collection = { id: string; name: string; short_code?: string | null };
export function ImportLinkWizard({
  collections,
  notebooks = {},
}: {
  collections: Collection[];
  notebooks?: Record<string, number[]>;
}) {
  const [books, setBooks] = useState<Record<string, string>>({});
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<LinkImportPreview | null>(null);
  const [title, setTitle] = useState("");
  const [sections, setSections] = useState<StructuredSongSection[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [existing, setExisting] = useState("");
  const [structure, setStructure] = useState("");
  const [notes, setNotes] = useState("");
  const [number, setNumber] = useState("");
  const [structureTouched, setStructureTouched] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const [saved, setSaved] = useState<{ songId: string; created: boolean } | null>(null);
  const flight = useRef(false);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  function readLink(event: React.FormEvent) {
    event.preventDefault();
    if (flight.current) return;
    flight.current = true;
    setError("");
    setPreview(null);
    setSaved(null);
    start(async () => {
      try {
        const outcome = await previewSongLinkAction(url);
        if (!outcome.ok) {
          setError(outcome.error);
          return;
        }
        const result = outcome.data;
        setPreview(result);
        setTitle(result.title);
        setSections(result.sections);
        setExisting(result.matches.find((m) => m.sourceMatch)?.songId || "");
        setStructure(result.structure || structureFromSections(result.sections));
        setStructureTouched(false);
        setNumber("");
        setYoutubeUrl("");
        setNotes(
          [
            result.author && `Autor: ${result.author}`,
            result.album && `Album: ${result.album}`,
            result.topic && `Tematică: ${result.topic}`,
            `Sursa: ${result.url}`,
          ]
            .filter(Boolean)
            .join("\n"),
        );
        window.setTimeout(() => previewHeading.current?.focus(), 0);
      } catch {
        setError(
          "Citirea linkului nu a fost finalizată. Verifică sesiunea și conexiunea, apoi încearcă din nou.",
        );
      } finally {
        flight.current = false;
      }
    });
  }
  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!preview || flight.current) return;
    flight.current = true;
    setError("");
    start(async () => {
      try {
        const lyricsText = lyricsFromStructuredSections(sections);
        const outcome = await saveSongLinkAction({
          url: preview.url,
          title,
          lyricsText,
          sections,
          collectionIds: selected,
          notebooks: Object.fromEntries(
            selected
              .filter((id) => isChoirCollection(collections.find((c) => c.id === id)))
              .map((id) => [id, Number(books[id])]),
          ),
          existingSongId: existing || null,
          notes,
          structure: structure || structureFromSections(sections),
          songNumber: number,
          youtubeUrl,
        });
        if (!outcome.ok) {
          setError(outcome.error);
          return;
        }
        setSaved(outcome.data);
      } catch {
        setError(
          "Salvarea nu a fost confirmată. Verifică în colecție înainte de reîncercare; preview-ul este păstrat.",
        );
      } finally {
        flight.current = false;
      }
    });
  }
  return (
    <div className="link-import-wizard">
      <ol className="import-steps" aria-label="Pașii importului">
        <li>1. Adaugă linkul</li>
        <li>2. Verifică textul</li>
        <li>3. Alege colecțiile și salvează</li>
      </ol>
      <form onSubmit={readLink} className="link-reader-form">
        <label className="label" htmlFor="song-link">
          Linkul cântării
          <input
            id="song-link"
            className="input"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            placeholder="https://melodia.ro/cantari/... sau alt site"
            disabled={busy}
          />
        </label>
        <button className="btn" disabled={busy || !url.trim()}>
          {busy && !preview ? "Se citește pagina…" : "Citește linkul"}
        </button>
      </form>
      <p className="muted small">
        Linkuri publice Melodia, Resurse Creștine și alte site-uri cu versuri sau poezii. Verifică întotdeauna
        preview-ul. Pentru pagini protejate sau text disponibil doar în imagini, folosește importul din text.
      </p>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <section className="import-success" role="status">
          <h2>
            {saved.created ? "Cântarea a fost adăugată" : "Cântarea existentă a fost asociată colecțiilor"}
          </h2>
          <p>Poți deschide cântarea sau importa următorul link.</p>
          <div className="inline-form">
            <Link className="btn" href={`/songs/${saved.songId}`}>
              Deschide cântarea
            </Link>
            <button
              className="btn secondary"
              onClick={() => {
                setSaved(null);
                setPreview(null);
                setUrl("");
                document.getElementById("song-link")?.focus();
              }}
            >
              Importă alt link
            </button>
          </div>
        </section>
      ) : preview ? (
        <form onSubmit={save} className="link-preview-layout">
          <section className="link-preview-editor">
            <div className="section-header-row">
              <h2 tabIndex={-1} ref={previewHeading}>
                Verifică înainte de salvare
              </h2>
              <span className="badge">Preview</span>
            </div>
            <label className="label">
              Titlu
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={300}
                disabled={busy || !!existing}
              />
            </label>
            <div className="source-metadata">
              {preview.author ? (
                <span>
                  Autor: <strong>{preview.author}</strong>
                </span>
              ) : null}
              {preview.topic ? <span>Tematică: {preview.topic}</span> : null}
              <a href={preview.url} target="_blank" rel="noreferrer">
                Deschide pagina sursă ↗
              </a>
            </div>
            <ImportSectionEditor
              key={preview.sourceKey}
              initial={preview.sections}
              disabled={busy || !!existing}
              onChange={(next) => {
                setSections(next);
                if (!structureTouched) setStructure(structureFromSections(next));
              }}
            />
          </section>
          <aside className="link-preview-settings">
            {preview.matches.length ? (
              <section className="import-match-notice">
                <h3>Există cântări asemănătoare</h3>
                <p className="small">
                  Poți folosi cântarea existentă, păstrând versurile ei, sau crea una nouă. Același link deja
                  importat va reutiliza cântarea existentă.
                </p>
                <label className="label">
                  Cum vrei să continui?
                  <select
                    className="select"
                    value={existing}
                    onChange={(e) => setExisting(e.target.value)}
                    disabled={busy || preview.matches.some((m) => m.sourceMatch)}
                  >
                    <option value="">Creează o cântare nouă</option>
                    {preview.matches.map((m) => (
                      <option key={m.songId} value={m.songId}>
                        {m.title}
                        {m.sourceMatch ? " · același link" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {existing ? (
                  <Link href={`/songs/${existing}`} target="_blank">
                    Verifică cântarea existentă ↗
                  </Link>
                ) : null}
              </section>
            ) : null}
            <fieldset className="import-collection-picker" disabled={busy}>
              <legend>Adaugă în colecțiile existente</legend>
              <p className="muted small">Selectează cel puțin una. Poți bifa mai multe colecții.</p>
              <div className="import-collection-options">
                {collections.map((c) => (
                  <label
                    className={`import-collection-option${selected.includes(c.id) ? " selected" : ""}`}
                    key={c.id}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(c.id)}
                      onChange={(e) =>
                        setSelected((ids) =>
                          e.target.checked ? [...ids, c.id] : ids.filter((id) => id !== c.id),
                        )
                      }
                    />
                    <span>
                      {c.name}
                      {c.short_code ? <small>{c.short_code}</small> : null}
                    </span>
                  </label>
                ))}
              </div>
              {!collections.length ? (
                <p>
                  Nu ai colecții active. <Link href="/collections">Creează o colecție</Link>, apoi reîncarcă
                  pagina.
                </p>
              ) : null}
            </fieldset>
            {collections
              .filter((c) => selected.includes(c.id) && isChoirCollection(c))
              .map((c) => (
                <NotebookField
                  key={c.id}
                  collection={c}
                  value={books[c.id] || ""}
                  onChange={(v) => setBooks((b) => ({ ...b, [c.id]: v }))}
                  options={notebooks[c.id] || []}
                />
              ))}
            {selected.some((id) =>
              isYouthCollection(collections.find((collection) => collection.id === id)),
            ) ? (
              <section className="import-youtube-direct">
                <label className="label">
                  Link YouTube confirmat
                  <input
                    className="input"
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="Alege o sugestie sau lipește un link"
                  />
                </label>
                <YouTubeSuggestion
                  query={title}
                  collectionId={selected.find((id) =>
                    isYouthCollection(collections.find((collection) => collection.id === id)),
                  )}
                  onSelect={setYoutubeUrl}
                />
              </section>
            ) : null}
            <details className="import-optional-fields">
              <summary>Detalii opționale</summary>
              <div className="form-grid">
                <label className="label">
                  Număr în colecții
                  <input
                    className="input"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Automat dacă lași gol"
                    maxLength={60}
                    disabled={busy}
                  />
                </label>
                <label className="label">
                  Ordinea interpretării
                  <input
                    className="input"
                    value={structure}
                    onChange={(e) => {
                      setStructure(e.target.value);
                      setStructureTouched(true);
                    }}
                    maxLength={500}
                    disabled={busy || !!existing}
                  />
                  <small>Este completată automat după secțiuni, dar o poți modifica.</small>
                </label>
                <label className="label">
                  Note și sursă
                  <textarea
                    className="textarea"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    maxLength={5000}
                    disabled={busy || !!existing}
                  />
                </label>
              </div>
            </details>
            <p className="muted small">
              {selected.length} {selected.length === 1 ? "colecție selectată" : "colecții selectate"}.{" "}
              {existing
                ? "Versurile existente rămân nemodificate."
                : "Cântarea va putea fi editată și după salvare."}
            </p>
            <button
              className="btn full-width"
              disabled={
                busy ||
                !selected.length ||
                !title.trim() ||
                lyricsFromStructuredSections(sections).length < 20
              }
            >
              {busy
                ? "Se salvează…"
                : existing
                  ? "Adaugă cântarea în colecții"
                  : "Salvează cântarea în colecții"}
            </button>
          </aside>
        </form>
      ) : null}
    </div>
  );
}
