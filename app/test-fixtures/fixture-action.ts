"use server";
import { cookies } from "next/headers";
import type { LyricsSaveResult } from "@/features/songs/server/lyrics";
export async function saveFixtureLyrics(data: FormData): Promise<LyricsSaveResult> {
  const jar = await cookies();
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.SONGAPP_E2E_FIXTURES !== "1" ||
    jar.get("songapp_test_session")?.value !== "editor"
  )
    return { ok: false, error: "Acces interzis." };
  const revision = jar.get("songapp_test_revision")?.value || "0";
  if (data.get("expected_revision") !== revision)
    return { ok: false, error: "Cântarea a fost modificată între timp. Textul tău este păstrat." };
  if (data.get("title") === "SIMULATE FAILURE")
    return { ok: false, error: "Salvare întreruptă. Textul tău este păstrat." };
  const texts = Array.from({ length: Number(data.get("sections_count")) }, (_, i) =>
    String(data.get(`section_content_${i}`) || ""),
  ).filter(Boolean);
  jar.set("songapp_test_text", encodeURIComponent(texts.join("\n\n")), { path: "/", sameSite: "lax" });
  jar.set("songapp_test_revision", String(Number(revision) + 1), { path: "/", sameSite: "lax" });
  return {
    ok: true,
    destination: `/test-fixtures?lyrics_saved=11111111-1111-4111-8111-111111111111.${Date.now()}`,
  };
}
