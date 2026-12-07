import JSZip, { type JSZipObject } from "jszip";
export class ImportBudget {
  bytes = 0;
  readonly deadline: number;
  constructor(
    readonly maxBytes = 200 * 1024 * 1024,
    readonly maxEntryBytes = 25 * 1024 * 1024,
    milliseconds = 30000,
  ) {
    this.deadline = Date.now() + milliseconds;
  }
  check() {
    if (Date.now() > this.deadline)
      throw new Error("Importul a depășit timpul permis. Împarte fișierele în loturi mai mici.");
  }
  consume(size: number, entryBytes: number) {
    this.check();
    if (entryBytes > this.maxEntryBytes || this.bytes + size > this.maxBytes)
      throw new Error("Arhiva depășește limita de decomprimare (25 MB/fișier, 200 MB total).");
    this.bytes += size;
  }
}
export async function openImportZip(buffer: Buffer, budget: ImportBudget) {
  budget.check();
  // Bound directory allocation before JSZip parses it. ZIP64 is unnecessary for
  // song imports; rejecting it also avoids trusting truncated 16-bit counters.
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--)
    if (buffer.readUInt32LE(i) === 0x06054b50 && i + 22 + buffer.readUInt16LE(i + 20) === buffer.length) {
      end = i;
      break;
    }
  if (
    end < 0 ||
    buffer.readUInt16LE(end + 10) > 2000 ||
    buffer.readUInt16LE(end + 8) !== buffer.readUInt16LE(end + 10) ||
    buffer.readUInt16LE(end + 4) !== 0 ||
    buffer.readUInt16LE(end + 6) !== 0
  )
    throw new Error("Arhivă invalidă, ZIP64 sau prea multe fișiere (maximum 2.000).");
  const directorySize = buffer.readUInt32LE(end + 12);
  const directoryStart = buffer.readUInt32LE(end + 16);
  if (directoryStart + directorySize !== end) throw new Error("Arhivă invalidă: director ZIP inconsistent.");
  let cursor = directoryStart,
    count = 0,
    declaredTotal = 0;
  while (cursor < end) {
    budget.check();
    if (cursor + 46 > end || buffer.readUInt32LE(cursor) !== 0x02014b50 || ++count > 2000)
      throw new Error("Arhivă invalidă sau prea multe fișiere.");
    const size = buffer.readUInt32LE(cursor + 24);
    declaredTotal += size;
    if (size > budget.maxEntryBytes || declaredTotal > budget.maxBytes)
      throw new Error("Arhiva declară prea mult conținut decomprimat.");
    cursor +=
      46 +
      buffer.readUInt16LE(cursor + 28) +
      buffer.readUInt16LE(cursor + 30) +
      buffer.readUInt16LE(cursor + 32);
  }
  if (cursor !== end || count !== buffer.readUInt16LE(end + 10))
    throw new Error("Arhivă invalidă: numărul intrărilor diferă.");
  const zip = await JSZip.loadAsync(buffer);
  const entries = Object.values(zip.files);
  if (entries.length > 2000) throw new Error("Prea multe intrări în arhivă.");
  let total = 0;
  for (const entry of entries) {
    const size =
      (entry as JSZipObject & { _data?: { uncompressedSize?: number } })._data?.uncompressedSize || 0;
    if (
      !Number.isSafeInteger(size) ||
      size < 0 ||
      size > budget.maxEntryBytes ||
      (total += size) > budget.maxBytes
    )
      throw new Error("Arhiva declară prea mult conținut decomprimat.");
  }
  return zip;
}
export async function readImportEntry(entry: JSZipObject, budget: ImportBudget): Promise<Buffer> {
  budget.check();
  return new Promise((resolve, reject) => {
    // JSZip exposes internalStream at runtime; its typings omit it on objects.
    type EntryStream = {
      on(event: "data", handler: (chunk: Uint8Array) => void): EntryStream;
      on(event: "error", handler: (error: unknown) => void): EntryStream;
      on(event: "end", handler: () => void): EntryStream;
      pause(): EntryStream;
      resume(): EntryStream;
    };
    const stream = (entry as JSZipObject & { internalStream(type: string): EntryStream }).internalStream(
      "uint8array",
    );
    const chunks: Buffer[] = [];
    let length = 0,
      settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      stream.pause();
      clearTimeout(timer);
      reject(error);
    };
    const timer = setTimeout(
      () => fail(new Error("Decomprimarea a depășit timpul permis.")),
      Math.max(1, budget.deadline - Date.now()),
    );
    stream
      .on("data", (chunk: Uint8Array) => {
        if (settled) return;
        try {
          length += chunk.byteLength;
          budget.consume(chunk.byteLength, length);
          chunks.push(Buffer.from(chunk));
        } catch (error) {
          fail(error);
        }
      })
      .on("error", fail)
      .on("end", () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(Buffer.concat(chunks, length));
        }
      })
      .resume();
  });
}
