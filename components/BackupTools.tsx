"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import {
  attachmentPaths,
  hash,
  programDocument,
  readPackage,
  type PackageData,
  type Attachment,
} from "@/lib/backup-package";
import { resourceNames, fieldNames } from "@/lib/activity-labels";
import { useRouter } from "next/navigation";
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function ExportPackageButton({ meetingId }: { meetingId?: string }) {
  const [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  async function run() {
    setBusy(true);
    setStatus("Pregătesc datele…");
    try {
      const { default: JSZip } = await import("jszip");
      const db = createClient();
      const { data, error } = await db.rpc("export_package_v64", { p_meeting: meetingId || null });
      if (error) throw error;
      const pkg = data as PackageData,
        zip = new JSZip(),
        attachments: Attachment[] = [];
      const paths = attachmentPaths(pkg);
      let done = 0,
        totalBytes = 0;
      // Sequential transfer bounds peak memory and avoids flooding Storage with 1,600 requests.
      for (const path of paths) {
        setStatus(`Descarc fișierele: ${++done}/${paths.length}`);
        const { data: blob, error: e } = await db.storage.from("song-files").download(path);
        if (e || !blob) throw Error("Nu pot descărca " + path + ". Backupul nu a fost creat.");
        totalBytes += blob.size;
        if (totalBytes > 490 * 1024 * 1024)
          throw Error("Atașamentele depășesc limita curentă de backup (500 MB).");
        const bytes = await blob.arrayBuffer(),
          sha256 = await hash(bytes);
        const ext =
          path
            .split(".")
            .pop()
            ?.toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .slice(0, 8) || "bin";
        const entry = `files/${sha256}.${ext}`;
        zip.file(entry, bytes);
        attachments.push({
          path,
          entry,
          sha256,
          size: bytes.byteLength,
          mime: blob.type || "application/octet-stream",
        });
      }
      const text = JSON.stringify(pkg);
      zip.file("data.json", text);
      zip.file(
        "manifest.json",
        JSON.stringify(
          {
            format: pkg.format,
            version: 64,
            kind: pkg.kind,
            createdAt: pkg.createdAt,
            dataHash: await hash(new TextEncoder().encode(text)),
            attachments,
          },
          null,
          2,
        ),
      );
      if (meetingId) zip.file("PROGRAM.html", programDocument(pkg, attachments));
      zip.file(
        "CITESTE.txt",
        "SongApp BCBgiroc\nPROGRAM.html se deschide local, fără cont. Fișierele folosite sunt în files/.\nRestaurare: Administrare → Backup și restaurare. Doar administratorii pot restaura.\nDatele personale și linkurile partajate pot exista în arhivă. Păstrează pachetul într-un loc privat.\nConturile și jurnalul sunt evidență, nu se restaurează. Nu include parole sau configurația Supabase.",
      );
      setStatus("Creez arhiva…");
      const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
      if (blob.size > 500 * 1024 * 1024) throw Error("Backupul depășește limita curentă de 500 MB.");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      save(
        blob,
        `SongApp-${meetingId ? "program" : "backup"}-${stamp}-${crypto.randomUUID().slice(0, 8)}.zip`,
      );
      setStatus(`Export complet: ${paths.length} fișiere.`);
    } catch (e) {
      setStatus("Eroare: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button className="btn secondary" onClick={run} disabled={busy}>
        {busy ? "Se pregătește…" : meetingId ? "Export program ↓" : "Descarcă backup complet ↓"}
      </button>
      <span className="small" role="status" style={{ display: "block" }}>
        {status}
      </span>
    </div>
  );
}

export function ExportDatabaseButton() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function run() {
    setBusy(true);
    setStatus("Pregătesc exportul bazei de date…");
    try {
      const { data, error } = await createClient().rpc("export_package_v64", { p_meeting: null });
      if (error || !data) throw new Error(error?.message || "Exportul nu a returnat date.");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      save(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" }),
        `SongApp-baza-de-date-${stamp}.json`,
      );
      setStatus("Exportul JSON a fost descărcat. Fișierele atașate nu sunt incluse.");
    } catch (error) {
      setStatus(`Eroare: ${(error as Error).message}`);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button className="btn secondary" type="button" disabled={busy} onClick={run}>
        {busy ? "Se pregătește…" : "Exportă baza de date (.json) ↓"}
      </button>
      <span className="small" role="status" style={{ display: "block" }}>
        {status}
      </span>
    </div>
  );
}
type Loaded = Awaited<ReturnType<typeof readPackage>>;
type Report = {
  ticket: string;
  expiresAt: string;
  summary: { table: string; added: number; changed: number; unchanged: number }[];
  changes: {
    table: string;
    label: string;
    id: string;
    action: string;
    fields: string[];
    before: Record<string, string>;
    after: Record<string, string>;
  }[];
};
export function RestorePackage() {
  const [loaded, setLoaded] = useState<Loaded | null>(null),
    [report, setReport] = useState<Report | null>(null),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(""),
    [confirm, setConfirm] = useState(false),
    [changePage, setChangePage] = useState(1);
  const router = useRouter();
  async function preview(file: File) {
    setBusy(true);
    setLoaded(null);
    setReport(null);
    setChangePage(1);
    setConfirm(false);
    setStatus("Verific integritatea arhivei…");
    try {
      const p = await readPackage(file);
      setStatus("Verific schimbările și conflictele…");
      const { data, error } = await createClient().rpc("restore_package_v64", { p_tables: p.tables });
      if (error) throw error;
      setLoaded(p);
      setReport(data);
      setStatus("Preview pregătit. Nicio modificare nu a fost salvată.");
    } catch (e) {
      setStatus("Eroare: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function restore() {
    if (!loaded || !report || !confirm) return;
    setBusy(true);
    try {
      const db = createClient();
      let done = 0;
      const used = new Set<string>();
      for (const a of loaded.manifest.attachments) {
        setStatus(`Încarc fișierele: ${++done}/${loaded.manifest.attachments.length}`);
        const path = "restored-v64/" + a.entry.slice(6);
        if (used.has(path)) continue;
        used.add(path);
        const blob = await loaded.zip.file(a.entry)!.async("blob");
        const { error } = await db.storage
          .from("song-files")
          .upload(path, blob, { upsert: false, contentType: a.mime });
        if (error) {
          const { data: existing, error: e } = await db.storage.from("song-files").download(path);
          if (e || !existing || (await hash(await existing.arrayBuffer())) !== a.sha256)
            throw Error("Încărcarea/verificarea a eșuat: " + a.path);
        }
      }
      setStatus("Aplic modificările…");
      const { error } = await db.rpc("restore_package_v64", {
        p_tables: loaded.tables,
        p_ticket: report.ticket,
      });
      if (error) throw error;
      setStatus("Restaurare finalizată.");
      setReport(null);
      setLoaded(null);
      setConfirm(false);
      try {
        localStorage.setItem("songapp:program-updated", String(Date.now()));
        const c = new BroadcastChannel("songapp-programs");
        c.postMessage("restored");
        c.close();
      } catch {}
      router.refresh();
    } catch (e) {
      setStatus(
        "Eroare: " + (e as Error).message + " Datele nu au fost restaurate. Poți genera un preview nou.",
      );
      setReport(null);
      setLoaded(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card">
      <h2>Restaurare cu preview</h2>
      <p>
        Adaugă și actualizează după identificator. Nu șterge înregistrările absente din arhivă. Conturile,
        drepturile și jurnalul existent rămân intacte.
      </p>
      <label className="label">
        Arhivă SongApp ZIP (maximum 500 MB)
        <input
          className="input"
          type="file"
          accept=".zip"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void preview(f);
          }}
        />
      </label>
      <p role="status">{status}</p>
      {report && (
        <>
          <h3>Schimbări propuse</h3>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Adăugate</th>
                  <th>Modificate</th>
                  <th>Neschimbate</th>
                </tr>
              </thead>
              <tbody>
                {report.summary.map((s) => (
                  <tr key={s.table}>
                    <td>{resourceNames[s.table] || s.table}</td>
                    <td>{s.added}</td>
                    <td>{s.changed}</td>
                    <td>{s.unchanged}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {loaded?.manifest.attachments.length} atașamente verificate. Preview valabil până la{" "}
            {new Date(report.expiresAt).toLocaleTimeString("ro-RO")}.
          </p>
          <details>
            <summary>Vezi toate înregistrările și câmpurile schimbate ({report.changes.length})</summary>
            <div style={{ maxHeight: 440, overflowY: "auto" }}>
              {report.changes.slice((changePage - 1) * 100, changePage * 100).map((c, i) => (
                <details key={i} style={{ padding: 8, borderBottom: "1px solid #ddd" }}>
                  <summary>
                    {c.action === "add" ? "Adaugă" : "Modifică"} · {c.label || c.id} ·{" "}
                    {resourceNames[c.table] || c.table}
                  </summary>
                  <table>
                    <thead>
                      <tr>
                        <th>Câmp</th>
                        <th>Înainte</th>
                        <th>După</th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.fields.map((f) => (
                        <tr key={f}>
                          <td>{fieldNames[f] || f}</td>
                          <td style={{ overflowWrap: "anywhere" }}>{c.before[f] || "—"}</td>
                          <td style={{ overflowWrap: "anywhere" }}>{c.after[f]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              ))}
            </div>
            {report.changes.length > 100 && (
              <div className="inline-form">
                <button
                  className="btn secondary"
                  disabled={changePage === 1}
                  onClick={() => setChangePage((p) => p - 1)}
                >
                  Înapoi
                </button>
                <span>
                  Pagina {changePage} / {Math.ceil(report.changes.length / 100)}
                </span>
                <button
                  className="btn secondary"
                  disabled={changePage * 100 >= report.changes.length}
                  onClick={() => setChangePage((p) => p + 1)}
                >
                  Următoarea
                </button>
              </div>
            )}
          </details>
          <p>
            Fișierele se încarcă înainte de aplicarea datelor. Dacă verificarea eșuează, datele rămân intacte;
            fișierele încărcate fără legături pot rămâne în Storage.
          </p>
          <label>
            <input
              type="checkbox"
              checked={confirm}
              onChange={(e) => setConfirm(e.target.checked)}
              disabled={busy}
            />{" "}
            Confirm schimbările de mai sus, inclusiv starea linkurilor publice din arhivă.
          </label>
          <div style={{ marginTop: 12 }}>
            <button className="btn" disabled={busy || !confirm} onClick={restore}>
              Confirmă restaurarea
            </button>{" "}
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => {
                setLoaded(null);
                setReport(null);
              }}
            >
              Anulează
            </button>
          </div>
        </>
      )}
    </section>
  );
}
