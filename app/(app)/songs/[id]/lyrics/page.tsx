import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SongSectionsEditor } from "@/components/SongSectionsEditor";
import { LyricsSaveForm } from "@/components/LyricsSaveForm";
import { safeSongReturnPath, songDetailHref } from "@/lib/return-path";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
};

function statusLabel(status?: string | null) {
  if (status === "approved") return "Verificat";
  if (status === "needs_review") return "Necesită verificare";
  if (status === "parsed") return "Extras automat";
  if (status === "failed") return "Import eșuat";
  if (status === "pending") return "În așteptare";
  return "Fără status";
}

function splitLyricsFallback(text?: string | null) {
  if (!text) return [];
  return text
    .split(/\n\s*\n/g)
    .map((content, index) => ({
      id: `fallback-${index}`,
      section_type: index === 1 ? "chorus" : "verse",
      section_label: index === 1 ? "R" : String(index + 1),
      content: content.trim(),
    }))
    .filter((section) => section.content.length > 0);
}

export default async function SongLyricsReviewPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const returnTo = safeSongReturnPath((await searchParams).returnTo);
  const supabase = await createClient();

  const [{ data: edit, error: editError }, { data: files }, { data: sources }] = await Promise.all([
    supabase.rpc("get_song_edit_v114", { p_song: id }),
    supabase
      .from("song_files")
      .select("id,file_name,import_status,parsed_text,parser_notes,created_at")
      .eq("song_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("song_sources")
      .select("song_number,source_title,song_collections(name,short_code)")
      .eq("song_id", id),
  ]);

  if (editError) throw new Error("Editorul nu poate fi încărcat. Verifică UPDATE-V114.sql.");
  const song = edit?.song;
  const sections = edit?.sections;
  if (!song) notFound();

  const sourceFile = (files || [])[0] as any;
  const initialSections = sections && sections.length > 0 ? sections : splitLyricsFallback(song.lyrics_text);
  const importStatus = sourceFile?.import_status || "needs_review";

  return (
    <>
      <div className="top-row">
        <div>
          <div className="eyebrow">Verificare import / versuri</div>
          <h1>{song.title}</h1>
          <div className="badges" style={{ marginTop: 12 }}>
            {(sources || []).map((source: any, index: number) => (
              <span className="badge" key={index}>
                {source.song_collections?.short_code || source.song_collections?.name || "Sursă"}
                {source.song_number ? ` nr. ${source.song_number}` : ""}
              </span>
            ))}
            <span className={importStatus === "approved" ? "badge" : "badge warning"}>
              {statusLabel(importStatus)}
            </span>
          </div>
        </div>
        <div className="inline-form">
          {returnTo && /^\/(meetings|program)\//.test(returnTo) ? (
            <Link className="btn secondary" href={returnTo}>
              ← Înapoi la program
            </Link>
          ) : null}
          <Link className="btn secondary" href="/review">
            Importuri
          </Link>
          <Link className="btn secondary" href={songDetailHref(song.id, returnTo)}>
            Înapoi la cântare
          </Link>
        </div>
      </div>

      <LyricsSaveForm mobileReturnHref={returnTo || songDetailHref(song.id)}>
        <input type="hidden" name="song_id" value={song.id} />
        <input type="hidden" name="expected_revision" value={song.content_revision_v114} />
        {returnTo ? <input type="hidden" name="return_to" value={returnTo} /> : null}

        <section className="card form-grid">
          <h2>Date principale</h2>
          <label className="label">
            Titlu
            <input className="input" name="title" defaultValue={song.title} required />
          </label>
          <label className="label">
            Structură
            <input
              className="input"
              name="structure"
              defaultValue={song.structure || ""}
              placeholder="ex: V1, R, V2, R"
            />
          </label>
          <label className="label">
            Status import
            <select className="select" name="import_status" defaultValue={importStatus}>
              <option value="needs_review">Necesită verificare</option>
              <option value="approved">Verificat / aprobat</option>
              <option value="parsed">Extras automat</option>
              <option value="pending">În așteptare</option>
              <option value="failed">Import eșuat</option>
            </select>
          </label>
          <div className="inline-form">
            <button className="btn lyrics-desktop-save" type="submit">
              Salvează versurile
            </button>
            <label className="check-inline">
              <input type="checkbox" name="go_back_to_review" />
              <span>după salvare, revino la importuri</span>
            </label>
          </div>
        </section>

        <section className="card">
          <h2>Fișier importat</h2>
          {sourceFile ? (
            <div className="grid">
              <div className="card-soft">
                <strong>{sourceFile.file_name}</strong>
                <p className="muted small">Status: {statusLabel(sourceFile.import_status)}</p>
                {sourceFile.parser_notes ? <p className="small">{sourceFile.parser_notes}</p> : null}
              </div>
              <details className="raw-import-box">
                <summary>Vezi textul brut extras din PPT/PDF/TXT</summary>
                <pre>{sourceFile.parsed_text || "Nu există text brut salvat."}</pre>
              </details>
            </div>
          ) : (
            <p className="muted">
              Această cântare nu are fișier importat asociat. Poți totuși edita versurile.
            </p>
          )}
        </section>

        <section className="card review-main-card">
          <SongSectionsEditor sections={initialSections as any[]} songTitle={song.title} />
        </section>
      </LyricsSaveForm>
    </>
  );
}
