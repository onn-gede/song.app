import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { ImportBudget, openImportZip, readImportEntry } from "../lib/import-budget";
import { cachedYouTubeSearch } from "../lib/youtube-search-cache";
import { boundedPdfText } from "../lib/pdf-import";
test("PDF process extracts, rejects malformed input and remains usable after cleanup", async () => {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const stream = "BT /F1 16 Tf 72 700 Td (SongApp PDF test) Tj ET";
  objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((value, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${value}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const result = await boundedPdfText(Buffer.from(pdf));
  assert.equal(result.pages, 1);
  assert.match(result.text, /SongApp PDF test/);
  await assert.rejects(() => boundedPdfText(Buffer.from("invalid PDF")));
  const again = await boundedPdfText(Buffer.from(pdf));
  assert.equal(again.pages, 1);
  assert.match(again.text, /SongApp PDF test/);
  await assert.rejects(() => boundedPdfText(Buffer.alloc(25 * 1024 * 1024 + 1)), /25 MB/);
});
test("PDF subprocess failure is reported without terminating the caller", async () => {
  const original = process.cwd();
  const directory = await mkdtemp(join(tmpdir(), "songapp-pdf-crash-"));
  try {
    await mkdir(join(directory, "node_modules/pdf-parse"), { recursive: true });
    await writeFile(join(directory, "package.json"), "{}");
    await writeFile(join(directory, "node_modules/pdf-parse/package.json"), '{"main":"index.cjs"}');
    await writeFile(join(directory, "node_modules/pdf-parse/index.cjs"), "process.exit(23);");
    process.chdir(directory);
    await assert.rejects(() => boundedPdfText(Buffer.from("PDF crash fixture")), /cod 23/);
  } finally {
    process.chdir(original);
    await rm(directory, { recursive: true, force: true });
  }
});
test("ZIP budgets reject decompression bombs and consume real streamed bytes", async () => {
  const zip = new JSZip();
  zip.file("lyrics.txt", "Abc\n".repeat(1000));
  const bytes = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  await assert.rejects(() => openImportZip(bytes, new ImportBudget(500, 500)), /decomprimat/);
  const budget = new ImportBudget(8000, 8000);
  const loaded = await openImportZip(bytes, budget);
  assert.equal((await readImportEntry(loaded.file("lyrics.txt")!, budget)).length, 4000);
  assert.equal(budget.bytes, 4000);
  const expired = new ImportBudget(8000, 8000, -1);
  await assert.rejects(() => openImportZip(bytes, expired), /timpul/);
  await assert.rejects(() => openImportZip(Buffer.from("invalid"), new ImportBudget()), /Arhivă/);
});
test("YouTube search coalesces identical requests, but does not cache failures", async () => {
  let calls = 0;
  const load = async () => {
    calls++;
    return { results: [1] };
  };
  const [a, b] = await Promise.all([
    cachedYouTubeSearch("test-v114", load),
    cachedYouTubeSearch("test-v114", load),
  ]);
  assert.deepEqual(a, b);
  assert.equal(calls, 1);
  let failed = 0;
  const bad = async () => {
    failed++;
    throw Error("offline");
  };
  await assert.rejects(() => cachedYouTubeSearch("bad-v114", bad));
  await assert.rejects(() => cachedYouTubeSearch("bad-v114", bad));
  assert.equal(failed, 2);
});
