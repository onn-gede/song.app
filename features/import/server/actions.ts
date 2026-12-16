"use server";
import { notebookNumber } from "@/lib/notebooks";
import {
  normalizeCode,
  getExtension,
  parseSections,
  removeRepeatedTitleLines,
  normalizeForLooseCompare,
  parseSingleFile,
  failedParsedImport,
} from "./parsers";

import { requireProfile } from "@/lib/auth";

import { revalidatePath, refresh } from "next/cache";
import { redirect } from "next/navigation";

import { parseFreeShow } from "@/lib/freeshow";
import { normalizeYouTubeUrl } from "@/lib/youtube";
import {
  PRESENTATION_FILE_LIMIT_BYTES,
  SERVER_ACTION_UPLOAD_LIMIT_BYTES,
  SERVER_ACTION_UPLOAD_LIMIT_MB,
} from "@/lib/upload-limits";
import type {
  ConfirmImportBatchError,
  ConfirmImportBatchResult,
  ImportDuplicateCandidate,
  ImportPreviewItem,
  ImportPreviewResult,
  ParsedImport,
} from "@/features/import/types";

const allowedSourceTypes = new Set(["manual", "pptx", "ppt", "pdf", "txt", "docx", "other"]);
const supportedFileExtensions = new Set(["txt", "md", "pptx", "ppt", "pdf", "zip"]);

const STORAGE_BUCKET = "song-files";

function readString(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function readNullableString(formData: FormData, key: string) {
  const value = readString(formData, key);
  return value.length > 0 ? value : null;
}

function readNullableInteger(formData: FormData, key: string) {
  const raw = readString(formData, key);
  if (!raw) return null;
  const value = Number.parseInt(raw, 10);
  if (Number.isNaN(value)) return null;
  return value;
}

async function maybeCreateCollection(name: string, sourceType: string) {
  const supabase = (await requireProfile("editor")).supabase;
  const shortCodeBase = normalizeCode(name) || "IMPORT";
  const { data: existing } = await supabase
    .from("song_collections")
    .select("id")
    .ilike("name", name)
    .maybeSingle();

  if (existing?.id) return existing.id;

  const { data: sameCode } = await supabase
    .from("song_collections")
    .select("short_code")
    .like("short_code", `${shortCodeBase}%`);

  const used = new Set((sameCode || []).map((item: any) => item.short_code));
  let shortCode = shortCodeBase;
  let counter = 2;
  while (used.has(shortCode)) {
    shortCode = `${shortCodeBase}_${counter}`.slice(0, 28);
    counter += 1;
  }

  const { data, error } = await supabase
    .from("song_collections")
    .insert({ name, short_code: shortCode, source_type: sourceType, is_active: true })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return data.id as string;
}

async function resolveCollectionId(formData: FormData, sourceType: string) {
  const selectedCollectionId = readString(formData, "collection_id");
  const newCollectionName = readString(formData, "new_collection_name");
  if (!selectedCollectionId && !newCollectionName) throw new Error("Alege o colecție sau creează una nouă.");
  return selectedCollectionId || (await maybeCreateCollection(newCollectionName, sourceType));
}

async function uploadOriginalFile(_file: File, _collectionId: string) {
  // v18: nu mai stocăm fișierul original în Supabase Storage.
  // După extragerea textului, păstrăm doar datele necesare în DB ca să nu ocupăm spațiu.
  return { storagePath: null, warning: null };
}

async function createSongFromParsedImport(
  parsed: ParsedImport,
  collectionId: string,
  formData: FormData,
  overrides?: { title?: string | null; songNumber?: string | null },
) {
  const supabase = (await requireProfile("editor")).supabase;
  const title = overrides?.title || parsed.title;
  const songNumber = overrides?.songNumber ?? parsed.songNumber;
  const bpm = readNullableInteger(formData, "bpm");
  const cleanLyrics = removeRepeatedTitleLines(parsed.lyricsText, title, songNumber);
  const sections = parseSections(parsed.lyricsText, title, songNumber);

  if (!title) throw new Error(`Nu am putut identifica titlul pentru ${parsed.fileName}.`);
  if (!cleanLyrics) throw new Error(`Nu am extras text din ${parsed.fileName}.`);
  if (bpm !== null && (bpm < 30 || bpm > 260)) throw new Error("BPM trebuie să fie între 30 și 260.");

  const { data: songId, error } = await supabase.rpc("import_song_notebook_v120", {
    p_data: {
      p_collection_id: collectionId,
      p_title: title,
      p_song_number: songNumber,
      p_lyrics_text: cleanLyrics,
      p_sections: sections,
      p_file_name: parsed.fileName,
      p_file_type: allowedSourceTypes.has(parsed.fileType) ? parsed.fileType : "other",
      p_parser_notes: parsed.parserNotes,
      p_default_key: readNullableString(formData, "default_key"),
      p_bpm: bpm,
      p_structure: readNullableString(formData, "structure"),
      p_notes: readNullableString(formData, "notes"),
      p_storage_path: parsed.storagePath || null,
      notebook_number: notebookNumber(readNullableString(formData, "notebook_number")),
    },
  });

  if (error) throw new Error(error.message);
  if (!songId) throw new Error("Importul nu a returnat ID-ul cântării create.");

  return songId as string;
}

export async function importTextSongAction(formData: FormData) {
  await requireProfile("editor");
  const title = readString(formData, "title");
  const lyricsText = readString(formData, "lyrics_text");
  const sourceType = readString(formData, "source_type") || "txt";
  const songNumber = readNullableString(formData, "song_number");

  if (!title) throw new Error("Titlul cântării este obligatoriu.");
  if (!allowedSourceTypes.has(sourceType)) throw new Error("Tipul sursei nu este valid.");

  const collectionId =
    readString(formData, "collection_id") || readString(formData, "new_collection_name")
      ? await resolveCollectionId(formData, sourceType)
      : await (async () => {
          const { supabase } = await requireProfile("editor");
          const { data, error } = await supabase.rpc("ensure_manual_collection_v47");
          if (error || !data) throw new Error(error?.message || "Colecția nu poate fi creată.");
          return String(data);
        })();
  if (!lyricsText) {
    const { supabase } = await requireProfile("editor");
    const bpm = readNullableInteger(formData, "bpm");
    const { data: createdSongId, error } = await supabase.rpc("import_song_notebook_v120", {
      p_data: {
        p_collection_id: collectionId,
        p_title: title,
        p_song_number: songNumber,
        p_default_key: readNullableString(formData, "default_key"),
        p_bpm: bpm,
        p_structure: readNullableString(formData, "structure"),
        p_notes: readNullableString(formData, "notes"),
        notebook_number: notebookNumber(readNullableString(formData, "notebook_number")),
      },
    });
    if (error || !createdSongId) throw new Error(error?.message || "Cântarea nu a putut fi adăugată.");
    await assignInitialCategory(String(createdSongId), formData);
    await saveImportYouTubeLink(String(createdSongId), formData);
    revalidatePath("/dashboard");
    revalidatePath("/songs");
    revalidatePath("/collections");
    refresh();
    redirect(`/songs/${createdSongId}`);
  }
  const parsed: ParsedImport = {
    fileName: `${songNumber ? `${songNumber} - ` : ""}${title}.txt`,
    fileType: sourceType === "manual" ? "txt" : (sourceType as any),
    title,
    songNumber,
    lyricsText,
    parserNotes: "Import manual din text. Verifică împărțirea pe secțiuni.",
    storagePath: null,
  };
  const createdSongId = await createSongFromParsedImport(parsed, collectionId, formData, {
    title,
    songNumber,
  });
  await assignInitialCategory(String(createdSongId), formData);
  await saveImportYouTubeLink(String(createdSongId), formData);

  revalidatePath("/dashboard");
  revalidatePath("/songs");
  revalidatePath("/review");
  revalidatePath("/collections");
  refresh();
  redirect(`/songs/${createdSongId}/lyrics`);
}

async function saveImportYouTubeLink(songId: string, formData: FormData) {
  const raw = readString(formData, "youtube_url");
  if (!raw) return;
  const { supabase } = await requireProfile("editor");
  const { error } = await supabase
    .from("songs")
    .update({ youtube_url: normalizeYouTubeUrl(raw) })
    .eq("id", songId);
  if (error) throw new Error(error.message);
}

async function assignInitialCategory(songId: string, formData: FormData) {
  const categoryId = readString(formData, "category_id");
  if (!categoryId) return;
  if (!/^[0-9a-f-]{36}$/i.test(categoryId)) throw new Error("Categoria selectată nu este validă.");
  const { supabase } = await requireProfile("editor");
  const { error } = await supabase.rpc("assign_song_category_v62", {
    p_song_id: songId,
    p_category_id: categoryId,
  });
  if (error) throw new Error(error.message);
}

export async function importFreeShowAction(formData: FormData) {
  await requireProfile("editor");
  const raw = readString(formData, "freeshow_json");
  if (!raw || raw.length > 5 * 1024 * 1024) throw new Error("Fișierul FreeShow lipsește sau este prea mare.");
  let imported;
  try {
    imported = parseFreeShow(raw);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Fișierul FreeShow nu poate fi interpretat.");
  }
  const title = readString(formData, "title") || imported.title;
  if (!title) throw new Error("Titlul cântării este obligatoriu.");
  const selectedCollection = readString(formData, "collection_id");
  const collectionId =
    selectedCollection ||
    (await (async () => {
      const { supabase } = await requireProfile("editor");
      const { data, error } = await supabase.rpc("ensure_manual_collection_v47");
      if (error || !data) throw new Error(error?.message || "Colecția manuală nu poate fi pregătită.");
      return String(data);
    })());
  const metadata = new FormData();
  metadata.set("notebook_number", readString(formData, "notebook_number"));
  metadata.set("default_key", imported.defaultKey || readString(formData, "default_key"));
  metadata.set("structure", imported.structure || readString(formData, "structure"));
  const fileName = readString(formData, "file_name") || `${title}.show`;
  const parsed: ParsedImport = {
    fileName,
    fileType: "other",
    title,
    songNumber: readNullableString(formData, "song_number") || imported.songNumber,
    lyricsText: imported.lyricsText,
    parserNotes: `Import FreeShow din ${fileName}. Secțiunile și ordinea slide-urilor au fost păstrate.`,
    storagePath: null,
  };
  const createdSongId = await createSongFromParsedImport(parsed, collectionId, metadata, {
    title,
    songNumber: parsed.songNumber,
  });
  revalidatePath("/dashboard");
  revalidatePath("/songs");
  revalidatePath("/review");
  revalidatePath("/collections");
  refresh();
  redirect(`/songs/${createdSongId}/lyrics?imported=freeshow`);
}

async function getCollectionName(collectionId: string) {
  const supabase = (await requireProfile("editor")).supabase;
  const { data } = await supabase
    .from("song_collections")
    .select("name")
    .eq("id", collectionId)
    .maybeSingle();
  return data?.name || "Colecție import";
}

async function findDuplicateCandidates(
  parsedImports: ParsedImport[],
  collectionId: string,
  notebook: number | null = null,
) {
  const supabase = (await requireProfile("editor")).supabase;
  const duplicateMap: Record<number, ImportDuplicateCandidate[]> = {};
  const numbers = Array.from(
    new Set(parsedImports.map((item) => item.songNumber).filter(Boolean)),
  ) as string[];

  if (numbers.length > 0) {
    const { data: sources } = await supabase
      .from("song_sources")
      .select(
        "song_id,song_number,source_title,collection_id,notebook_number,songs(id,title),song_collections(name)",
      )
      .eq("collection_id", collectionId)
      .in("song_number", numbers);

    for (const source of (sources || []) as any[]) {
      if ((source.notebook_number || null) !== notebook) continue;
      parsedImports.forEach((item, index) => {
        if (!item.songNumber || String(source.song_number || "") !== String(item.songNumber)) return;
        const song = Array.isArray(source.songs) ? source.songs[0] : source.songs;
        const collection = Array.isArray(source.song_collections)
          ? source.song_collections[0]
          : source.song_collections;
        if (!song?.id) return;
        duplicateMap[index] = duplicateMap[index] || [];
        duplicateMap[index].push({
          songId: song.id,
          title: song.title || source.source_title || "Cântare existentă",
          songNumber: source.song_number || null,
          collectionName: collection?.name || null,
          reason: `același număr în colecție: ${source.song_number}`,
        });
      });
    }
  }

  const { data: songs } = await supabase.from("songs").select("id,title").eq("is_active", true).limit(5000);

  const existingByLooseTitle = new Map<string, any[]>();
  for (const song of (songs || []) as any[]) {
    const key = normalizeForLooseCompare(song.title || "");
    if (!key) continue;
    const list = existingByLooseTitle.get(key) || [];
    list.push(song);
    existingByLooseTitle.set(key, list);
  }

  parsedImports.forEach((item, index) => {
    const key = normalizeForLooseCompare(item.title || "");
    const matches = key ? existingByLooseTitle.get(key) || [] : [];
    for (const song of matches) {
      const alreadyListed = (duplicateMap[index] || []).some((candidate) => candidate.songId === song.id);
      if (alreadyListed) continue;
      duplicateMap[index] = duplicateMap[index] || [];
      duplicateMap[index].push({
        songId: song.id,
        title: song.title,
        songNumber: null,
        collectionName: null,
        reason: "titlu foarte asemănător / identic",
      });
    }
  });

  return duplicateMap;
}

function getParsedImportIssues(item: ParsedImport) {
  const issues: string[] = [];
  const parserNotes = String(item.parserNotes || "").trim();
  if (parserNotes.startsWith("IMPORT EȘUAT:")) {
    issues.push(parserNotes.replace(/^IMPORT EȘUAT:\s*/i, ""));
  }
  if (!String(item.title || "").trim()) {
    issues.push(`Nu am putut identifica titlul pentru ${item.fileName}.`);
  }
  if (!String(item.lyricsText || "").trim()) {
    issues.push(`Nu am extras text din ${item.fileName}.`);
  }
  return Array.from(new Set(issues));
}

function importMetadataFromForm(formData: FormData) {
  const bpm = readNullableInteger(formData, "bpm");
  if (bpm !== null && (bpm < 30 || bpm > 260)) throw new Error("BPM trebuie să fie între 30 și 260.");
  return {
    notebookNumber: notebookNumber(readNullableString(formData, "notebook_number")),
    defaultKey: readNullableString(formData, "default_key"),
    bpm,
    structure: readNullableString(formData, "structure"),
    notes: readNullableString(formData, "notes"),
  };
}

function metadataToFormData(metadata: ImportPreviewResult["metadata"]) {
  const formData = new FormData();
  if (metadata.defaultKey) formData.set("default_key", metadata.defaultKey);
  if (metadata.bpm !== null && metadata.bpm !== undefined) formData.set("bpm", String(metadata.bpm));
  if (metadata.structure) formData.set("structure", metadata.structure);
  if (metadata.notes) formData.set("notes", metadata.notes);
  if (metadata.notebookNumber) formData.set("notebook_number", String(metadata.notebookNumber));
  return formData;
}

export async function previewSongFilesImportAction(formData: FormData): Promise<ImportPreviewResult> {
  await requireProfile("editor");
  const files = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (files.length === 0) throw new Error("Alege cel puțin un fișier TXT, PPT, PPTX, PDF sau ZIP.");
  if (files.length > 50)
    throw new Error(
      "Importă maximum 50 de fișiere/arhive odată. Pentru 500 de cântări, pune-le într-un ZIP.",
    );

  const titleOverride = readNullableString(formData, "title_override");
  const numberOverride = readNullableString(formData, "song_number_override");
  if (files.length > 1 && titleOverride)
    throw new Error("Titlul manual poate fi folosit doar când imporți un singur fișier.");

  const collectionId = await resolveCollectionId(formData, "pptx");
  const collectionName = await getCollectionName(collectionId);
  const parsedImports: ParsedImport[] = [];

  for (const file of files) {
    const { storagePath, warning } = await uploadOriginalFile(file, collectionId);
    try {
      const parsed = await parseSingleFile(file, storagePath, warning);
      parsedImports.push(...parsed);
    } catch (error) {
      const extension = getExtension(file.name);
      const message =
        error instanceof Error ? error.message : String(error || "Nu am putut procesa fișierul.");
      parsedImports.push(
        failedParsedImport(
          file.name,
          extension === "ppt"
            ? "ppt"
            : extension === "pptx"
              ? "pptx"
              : extension === "pdf"
                ? "pdf"
                : extension === "zip"
                  ? "zip"
                  : "txt",
          message,
          storagePath,
        ),
      );
    }
  }

  if (parsedImports.length === 0) throw new Error("Nu am extras nicio cântare din fișierele selectate.");

  if (parsedImports.length === 1) {
    if (titleOverride) parsedImports[0].title = titleOverride;
    if (numberOverride !== null) parsedImports[0].songNumber = numberOverride;
  }

  const duplicates = await findDuplicateCandidates(
    parsedImports,
    collectionId,
    notebookNumber(readNullableString(formData, "notebook_number")),
  );
  const items = parsedImports.map((item, index) => {
    const importIssues = getParsedImportIssues(item);
    return {
      ...item,
      previewId: crypto.randomUUID(),
      duplicates: duplicates[index] || [],
      importIssues,
      canImport: importIssues.length === 0,
    };
  });

  return {
    collectionId,
    collectionName,
    items,
    duplicateCount: items.filter((item) => item.duplicates.length > 0).length,
    metadata: importMetadataFromForm(formData),
  };
}

async function overwriteSongFromParsedImport(
  parsed: ParsedImport,
  collectionId: string,
  metadata: ImportPreviewResult["metadata"],
  targetSongId: string,
) {
  const supabase = (await requireProfile("editor")).supabase;
  const title = parsed.title;
  const cleanLyrics = removeRepeatedTitleLines(parsed.lyricsText, title, parsed.songNumber);
  const sections = parseSections(parsed.lyricsText, title, parsed.songNumber);

  if (!title) throw new Error(`Nu am putut identifica titlul pentru ${parsed.fileName}.`);
  if (!cleanLyrics) throw new Error(`Nu am extras text din ${parsed.fileName}.`);

  const { data: songId, error } = await supabase.rpc("overwrite_song_with_sections_notebook_v120", {
    p_notebook: metadata.notebookNumber || null,
    p_song_id: targetSongId,
    p_collection_id: collectionId,
    p_title: title,
    p_song_number: parsed.songNumber,
    p_lyrics_text: cleanLyrics,
    p_sections: sections,
    p_file_name: parsed.fileName,
    p_file_type: allowedSourceTypes.has(parsed.fileType) ? parsed.fileType : "other",
    p_parser_notes: `${parsed.parserNotes} Importul a suprascris o cântare existentă.`.trim(),
    p_default_key: metadata.defaultKey,
    p_bpm: metadata.bpm,
    p_structure: metadata.structure,
    p_notes: metadata.notes,
    p_storage_path: parsed.storagePath || null,
  });

  if (error) throw new Error(error.message);
  return (songId || targetSongId) as string;
}

export async function confirmSongFilesImportBatchAction(input: {
  collectionId: string;
  metadata: ImportPreviewResult["metadata"];
  items: ImportPreviewItem[];
  decisions: Record<string, string>;
  targets: Record<string, string>;
}): Promise<ConfirmImportBatchResult> {
  await requireProfile("editor");
  if (!input.collectionId || !Array.isArray(input.items)) {
    throw new Error("Datele lotului de import nu sunt valide.");
  }

  const createdOrUpdatedIds: string[] = [];
  const errors: ConfirmImportBatchError[] = [];
  let skipped = 0;

  for (const item of input.items) {
    const previewId = item.previewId;
    const decision = input.decisions?.[previewId] || (item.duplicates.length > 0 ? "skip" : "create");

    if (decision === "skip") {
      skipped += 1;
      continue;
    }

    const importIssues = getParsedImportIssues(item);
    if (importIssues.length > 0) {
      skipped += 1;
      errors.push({
        previewId,
        fileName: item.fileName,
        title: item.title || item.fileName,
        message: importIssues.join(" "),
      });
      continue;
    }

    try {
      if (decision === "overwrite") {
        const targetSongId = input.targets?.[previewId] || item.duplicates[0]?.songId;
        if (!targetSongId) {
          skipped += 1;
          errors.push({
            previewId,
            fileName: item.fileName,
            title: item.title || item.fileName,
            message: "Nu am găsit cântarea țintă pentru suprascriere.",
          });
          continue;
        }
        createdOrUpdatedIds.push(
          await overwriteSongFromParsedImport(item, input.collectionId, input.metadata, targetSongId),
        );
        continue;
      }

      const createdSongId = await createSongFromParsedImport(
        item,
        input.collectionId,
        metadataToFormData(input.metadata),
        {
          title: item.title,
          songNumber: item.songNumber,
        },
      );

      createdOrUpdatedIds.push(createdSongId);
    } catch (err) {
      skipped += 1;
      errors.push({
        previewId,
        fileName: item.fileName,
        title: item.title || item.fileName,
        message: err instanceof Error ? err.message : "Nu am putut importa această cântare.",
      });
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/songs");
  revalidatePath("/review");
  revalidatePath("/collections");
  refresh();

  return {
    processed: input.items.length,
    createdOrUpdatedIds,
    skipped,
    errors,
  };
}

export async function confirmSongFilesImportAction(formData: FormData) {
  await requireProfile("editor");
  const rawPayload = readString(formData, "preview_payload");
  if (!rawPayload) throw new Error("Lipsește analiza importului. Reîncarcă pagina și încearcă din nou.");

  const payload = JSON.parse(rawPayload) as ImportPreviewResult;
  if (!payload.collectionId || !Array.isArray(payload.items))
    throw new Error("Datele importului nu sunt valide.");

  const createdOrUpdatedIds: string[] = [];
  let skipped = 0;

  for (const item of payload.items) {
    const decision =
      readString(formData, `decision_${item.previewId}`) || (item.duplicates.length > 0 ? "skip" : "create");
    if (decision === "skip") {
      skipped += 1;
      continue;
    }

    if (getParsedImportIssues(item).length > 0) {
      skipped += 1;
      continue;
    }

    if (decision === "overwrite") {
      const targetSongId = readString(formData, `target_${item.previewId}`) || item.duplicates[0]?.songId;
      if (!targetSongId) {
        skipped += 1;
        continue;
      }
      createdOrUpdatedIds.push(
        await overwriteSongFromParsedImport(item, payload.collectionId, payload.metadata, targetSongId),
      );
      continue;
    }

    const createdSongId = await createSongFromParsedImport(
      item,
      payload.collectionId,
      metadataToFormData(payload.metadata),
      {
        title: item.title,
        songNumber: item.songNumber,
      },
    );

    createdOrUpdatedIds.push(createdSongId);
  }

  revalidatePath("/dashboard");
  revalidatePath("/songs");
  revalidatePath("/review");
  revalidatePath("/collections");
  refresh();

  if (createdOrUpdatedIds.length === 1 && skipped === 0) redirect(`/songs/${createdOrUpdatedIds[0]}/lyrics`);
  redirect(`/review?status=needs_review&imported=${createdOrUpdatedIds.length}&skipped=${skipped}`);
}

export async function importSongFilesAction(formData: FormData) {
  await requireProfile("editor");
  const files = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (files.length === 0) throw new Error("Alege cel puțin un fișier TXT, PPT, PPTX, PDF sau ZIP.");
  if (files.length > 50) throw new Error("Importă maximum 50 de fișiere odată.");

  const titleOverride = readNullableString(formData, "title_override");
  const numberOverride = readNullableString(formData, "song_number_override");
  if (files.length > 1 && titleOverride)
    throw new Error("Titlul manual poate fi folosit doar când imporți un singur fișier.");

  const collectionId = await resolveCollectionId(formData, "pptx");
  const parsedImports: ParsedImport[] = [];

  for (const file of files) {
    const { storagePath, warning } = await uploadOriginalFile(file, collectionId);
    try {
      const parsed = await parseSingleFile(file, storagePath, warning);
      parsedImports.push(...parsed);
    } catch (error) {
      const extension = getExtension(file.name);
      const message =
        error instanceof Error ? error.message : String(error || "Nu am putut procesa fișierul.");
      parsedImports.push(
        failedParsedImport(
          file.name,
          extension === "ppt"
            ? "ppt"
            : extension === "pptx"
              ? "pptx"
              : extension === "pdf"
                ? "pdf"
                : extension === "zip"
                  ? "zip"
                  : "txt",
          message,
          storagePath,
        ),
      );
    }
  }

  if (parsedImports.length === 0) throw new Error("Nu am extras nicio cântare din fișierele selectate.");

  const createdSongIds: string[] = [];
  let skipped = 0;
  for (const parsed of parsedImports) {
    if (getParsedImportIssues(parsed).length > 0) {
      skipped += 1;
      continue;
    }

    try {
      const createdSongId = await createSongFromParsedImport(parsed, collectionId, formData, {
        title: parsedImports.length === 1 ? titleOverride : undefined,
        songNumber: parsedImports.length === 1 ? (numberOverride ?? parsed.songNumber) : parsed.songNumber,
      });
      createdSongIds.push(createdSongId);
    } catch {
      skipped += 1;
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/songs");
  revalidatePath("/review");
  revalidatePath("/collections");
  refresh();

  if (createdSongIds.length === 1 && skipped === 0) redirect(`/songs/${createdSongIds[0]}/lyrics`);
  redirect(`/review?status=needs_review&imported=${createdSongIds.length}&skipped=${skipped}`);
}
