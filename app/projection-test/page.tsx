import { SongPresentation } from "@/components/SongPresentation";
export default async function ProjectionTestPage({
  searchParams,
}: {
  searchParams: Promise<{ projection?: string; channel?: string }>;
}) {
  const query = await searchParams;
  return (
    <SongPresentation
      songId="projection-test"
      title="Test proiecție"
      returnHref="/projection-setup"
      slides={[
        {
          id: "test",
          label: "Test",
          content: "SongApp\nProiecție de test\nComenzile rămân pe ecranul principal.",
          lyricsOnly: true,
        },
      ]}
      projectionMode={query.projection === "1"}
      controlChannel={query.channel}
    />
  );
}
