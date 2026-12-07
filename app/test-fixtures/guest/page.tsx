import { notFound } from "next/navigation";
import { GuestLibrary } from "@/components/GuestLibrary";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; collection?: string }>;
}) {
  if (process.env.NODE_ENV !== "development" || process.env.SONGAPP_E2E_FIXTURES !== "1") notFound();
  const query = await searchParams;
  const collections = [
    { id: "tineri", name: "Cântări tineri" },
    { id: "cor", name: "Cor" },
  ];
  const all = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      title: "Har și pace",
      sources: [{ collection_id: "tineri", collection: "Cântări tineri", number: "510" }],
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      title: "Psalmul laudei",
      sources: [{ collection_id: "cor", collection: "Cor", number: "15" }],
    },
  ];
  const songs = all.filter(
    (song) =>
      (!query.q || song.title.toLowerCase().includes(query.q.toLowerCase())) &&
      (!query.collection || song.sources[0].collection_id === query.collection),
  );
  return (
    <GuestLibrary
      data={{ songs, collections, total: songs.length, page: 1, page_size: 40 }}
      query={query.q}
      collection={query.collection}
      basePath="/test-fixtures/guest"
    />
  );
}
