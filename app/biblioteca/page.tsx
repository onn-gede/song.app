import type { Metadata } from "next";
import { createPublicClient } from "@/lib/supabase/public";
import { GuestLibrary } from "@/components/GuestLibrary";
import { isUUID, type GuestLibraryPage } from "@/lib/guest-library";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Biblioteca de cântări · SongApp" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; collection?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = String(params.q || "")
      .trim()
      .slice(0, 160),
    collection = isUUID(params.collection || "") ? params.collection! : "",
    page = Math.max(1, Math.min(1000000, Number.parseInt(params.page || "1", 10) || 1));
  const { data, error } = await createPublicClient().rpc("guest_library_v115", {
    p_query: query,
    p_collection: collection || null,
    p_page: page,
  });
  if (error || !data)
    return (
      <main className="guest-library">
        <h1>Biblioteca de cântări</h1>
        <p>Biblioteca este temporar indisponibilă. Reîncearcă puțin mai târziu.</p>
        <a href="/">← SongApp</a>
      </main>
    );
  return <GuestLibrary data={data as GuestLibraryPage} query={query} collection={collection} />;
}
