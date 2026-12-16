"use client";
import { NotebookField } from "./CollectionImportFields";
import { isChoirCollection, notebookNumber } from "@/lib/notebooks";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { presentationDigest, presentationFileIdentity } from "@/lib/presentation-file";
import {
  PRESENTATION_BATCH_FILE_LIMIT,
  PRESENTATION_BATCH_LIMIT_BYTES,
  PRESENTATION_FILE_LIMIT_BYTES,
  SERVER_ACTION_UPLOAD_LIMIT_BYTES,
} from "@/lib/upload-limits";
type Item = {
  name: string;
  number: string;
  title: string;
  bytes: Uint8Array;
  sha: string;
  pdf?: Uint8Array;
  pdfSha?: string;
};
export function PresentationImportWizard({
  collections,
  notebooks = {},
}: {
  notebooks?: Record<string, number[]>;
  collections: { id: string; name: string; short_code?: string | null }[];
}) {
  const router = useRouter(),
    locked = useRef(false);
  const [book, setBook] = useState("");
  const [items, setItems] = useState<Item[]>([]),
    [collection, setCollection] = useState(""),
    [name, setName] = useState("Cartea Neagră - Cântările Evangheliei · PPT"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [all, setAll] = useState(false),
    [status, setStatus] = useState(""),
    [done, setDone] = useState(0),
    [destination, setDestination] = useState<string | null>(null),
    [finished, setFinished] = useState(false);
  async function load(files: FileList | null) {
    if (!files || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setItems([]);
    setFinished(false);
    setDone(0);
    setDestination(null);
    setStatus("Citesc numele și verific fișierele…");
    try {
      const candidates: { name: string; bytes: Uint8Array }[] = [];
      let total = 0;
      const accept = (name: string, bytes: Uint8Array) => {
        if (bytes.length > PRESENTATION_FILE_LIMIT_BYTES) throw Error("Fișier prea mare: " + name);
        total += bytes.length;
        if (total > PRESENTATION_BATCH_LIMIT_BYTES || candidates.length >= PRESENTATION_BATCH_FILE_LIMIT)
          throw Error("Lot prea mare. Folosește loturi mai mici.");
        candidates.push({ name: name.split(/[\\/]/).pop()!, bytes });
      };
      for (const file of Array.from(files)) {
        if (file.size > SERVER_ACTION_UPLOAD_LIMIT_BYTES) throw Error("Fișier prea mare.");
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (/\.zip$/i.test(file.name)) {
          const { default: JSZip } = await import("jszip");
          const zip = await JSZip.loadAsync(bytes);
          for (const e of Object.values(zip.files)) {
            if (e.dir || !/\.(pptx?|pdf)$/i.test(e.name)) continue;
            const declared = (e as any)._data?.uncompressedSize;
            if (
              typeof declared === "number" &&
              (declared > PRESENTATION_FILE_LIMIT_BYTES || total + declared > PRESENTATION_BATCH_LIMIT_BYTES)
            )
              throw Error("Arhiva conține fișiere prea mari.");
            accept(e.name, await e.async("uint8array"));
          }
        } else accept(file.name, bytes);
      }
      const pdfs = new Map<string, Uint8Array>();
      for (const c of candidates.filter((c) => /\.pdf$/i.test(c.name))) {
        const id = presentationFileIdentity(c.name);
        if (id) {
          if (pdfs.has(id.number)) throw Error("Mai multe PDF-uri cu numărul " + id.number);
          pdfs.set(id.number, c.bytes);
        }
      }
      const next: Item[] = [];
      for (const c of candidates.filter((c) => /\.pptx?$/i.test(c.name))) {
        const isPpt = /\.ppt$/i.test(c.name);
        if (
          (isPpt && ![0xd0, 0xcf, 0x11, 0xe0].every((v, i) => c.bytes[i] === v)) ||
          (!isPpt && (c.bytes[0] !== 0x50 || c.bytes[1] !== 0x4b))
        )
          throw Error("Format PPT/PPTX nevalid: " + c.name);
        const id = presentationFileIdentity(c.name);
        const pdf = id ? pdfs.get(id.number) : undefined;
        if (pdf && new TextDecoder().decode(pdf.subarray(0, 5)) !== "%PDF-") throw Error("PDF nevalid.");
        next.push({
          name: c.name,
          number: id?.number || "",
          title: id?.title || c.name.replace(/\.pptx?$/i, ""),
          bytes: c.bytes,
          sha: await presentationDigest(c.bytes),
          pdf,
          pdfSha: pdf ? await presentationDigest(pdf) : undefined,
        });
      }
      if (!next.length) throw Error("Nu am găsit prezentări PPT sau PPTX.");
      next.sort((a, b) => Number(a.number) - Number(b.number) || a.name.localeCompare(b.name));
      setItems(next);
      setStatus(`${next.length} prezentări pregătite. Verifică titlurile și destinația.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nu am putut citi fișierele.");
      setStatus("");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function upload() {
    if (locked.current || !items.length) return;
    const nums = new Set<string>();
    for (const item of items) {
      const num = String(Number(item.number));
      if (!/^\d{1,4}$/.test(item.number) || Number(item.number) < 1 || !item.title.trim() || nums.has(num)) {
        setError("Completează titlurile și numerele unice pentru toate prezentările.");
        setAll(true);
        return;
      }
      nums.add(num);
    }
    locked.current = true;
    setBusy(true);
    setError("");
    setFinished(false);
    setDone(0);
    try {
      const choir = isChoirCollection(collections.find((c) => c.id === collection) || { name });
      const selectedBook = choir ? notebookNumber(book) : null;
      if (choir && selectedBook === null) throw Error("Alege caietul pentru Cor.");
      const db = createClient();
      const call = async (rpc: string, args: Record<string, unknown>) => {
        const r = await db.rpc(rpc, args);
        if (r.error) throw Error(r.error.message);
        return r.data;
      };
      const dest = await call("presentation_collection_v58", {
        p_collection_id: collection || null,
        p_name: name,
      });
      setDestination(dest.id);
      let cursor = 0,
        confirmed = 0;
      const failures: string[] = [];
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (cursor < items.length) {
            const item = items[cursor++];
            try {
              setStatus(`Încarc ${item.number} · ${item.title}`);
              let pdf = item.pdf,
                pdfSha = item.pdfSha;
              if (!pdf) {
                const response = await fetch(`/api/presentation-preview/${item.sha}`, { cache: "no-store" });
                if (response.ok) {
                  pdf = new Uint8Array(await response.arrayBuffer());
                  pdfSha = await presentationDigest(pdf);
                }
              }
              const r = await call("register_presentation_notebook_v120", {
                p_notebook: selectedBook,
                p_collection_id: dest.id,
                p_number: item.number,
                p_title: item.title.trim(),
                p_file_name: item.name,
                p_sha256: item.sha,
                p_preview_sha256: pdfSha || null,
                p_first_line: null,
              });
              const original = await db.storage
                .from("song-files")
                .upload(r.path, new Blob([new Uint8Array(item.bytes).buffer]), {
                  contentType: /\.pptx$/i.test(item.name)
                    ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    : "application/vnd.ms-powerpoint",
                  upsert: true,
                });
              if (original.error) throw Error(original.error.message);
              if (pdf && r.previewPath) {
                const result = await db.storage
                  .from("song-files")
                  .upload(r.previewPath, new Blob([new Uint8Array(pdf).buffer]), {
                    contentType: "application/pdf",
                    upsert: true,
                  });
                if (result.error) throw Error(result.error.message);
              }
              await call("complete_presentation_v58", { p_file_id: r.fileId });
              confirmed++;
              setDone(confirmed);
            } catch (e) {
              failures.push(item.number + ": " + (e instanceof Error ? e.message : "Încărcare eșuată."));
            }
          }
        }),
      );
      setFinished(!failures.length);
      setStatus(`${confirmed} din ${items.length} prezentări confirmate în ${dest.name}.`);
      if (failures.length)
        setError(
          failures.slice(0, 8).join("\n") + "\nPoți relua importul; cântările confirmate nu se dublează.",
        );
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Importul a eșuat. Verifică UPDATE-V58.sql.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="presentation-import">
      <h3>Prezentări PPT / PPTX — titluri și fișiere</h3>
      <p className="muted small">
        Adaugă prezentările fără să fie necesară transcrierea versurilor. Fișierele rămân private. Un PDF cu
        același număr poate fi inclus pentru vizualizare în browser.
      </p>
      <label className="label">
        Fișiere sau arhivă ZIP
        <input
          type="file"
          multiple
          accept=".ppt,.pptx,.pdf,.zip"
          disabled={busy}
          onChange={(e) => void load(e.target.files)}
        />
      </label>
      {items.length ? (
        <>
          <div className="form-two">
            <label className="label">
              Destinație
              <select
                className="select"
                disabled={busy}
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
              >
                <option value="">Colecție PPT nouă / reluarea aceleiași colecții</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            {!collection ? (
              <label className="label">
                Numele colecției
                <input
                  className="input"
                  disabled={busy}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            ) : null}
          </div>
          <NotebookField
            collection={collections.find((c) => c.id === collection) || { name }}
            value={book}
            onChange={setBook}
            options={notebooks[collection] || []}
          />
          <p className="small muted">
            Numele fișierului original este păstrat. Numărul și titlul cântării pot fi corectate mai jos.
          </p>
          <table className="presentation-import-preview">
            <thead>
              <tr>
                <th>Nr.</th>
                <th>Titlu</th>
              </tr>
            </thead>
            <tbody>
              {items.slice(0, all ? items.length : 20).map((item, i) => (
                <tr key={item.name + ":" + i}>
                  <td style={{ width: 85 }}>
                    <input
                      className="input"
                      aria-label={`Număr pentru ${item.name}`}
                      value={item.number}
                      disabled={busy}
                      onChange={(e) =>
                        setItems((v) => v.map((x, j) => (j === i ? { ...x, number: e.target.value } : x)))
                      }
                    />
                  </td>
                  <td>
                    <input
                      className="input"
                      aria-label={`Titlu pentru ${item.name}`}
                      value={item.title}
                      disabled={busy}
                      onChange={(e) =>
                        setItems((v) => v.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length > 20 ? (
            <button className="quiet-button" type="button" disabled={busy} onClick={() => setAll(!all)}>
              {all ? "Arată primele 20" : `Arată toate cele ${items.length}`}
            </button>
          ) : null}
          <button className="btn" type="button" disabled={busy || finished} onClick={() => void upload()}>
            {busy ? "Se încarcă…" : finished ? "Import confirmat" : `Importă ${items.length} prezentări`}
          </button>
        </>
      ) : null}
      {status ? (
        <div className="presentation-import-progress" role="status">
          {status}
          {items.length ? <progress value={done} max={items.length} /> : null}
        </div>
      ) : null}
      {error ? (
        <p className="error" style={{ whiteSpace: "pre-wrap" }} role="alert">
          {error}
        </p>
      ) : null}
      {destination && !busy ? (
        <Link className="btn secondary" href={`/songs?collection=${destination}`}>
          Vezi cântările colecției
        </Link>
      ) : null}
    </section>
  );
}
