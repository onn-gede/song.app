import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { LibraryToolbar } from "@/components/LibraryToolbar";
import { SongsBulkList } from "@/components/SongsBulkList";
import {
  libraryFilterValues,
  parseLibraryFilters,
  LIBRARY_FILTER_COOKIE,
  type LibraryFilters,
} from "@/lib/library";
export default async function LibraryFixture({ searchParams }: { searchParams: Promise<LibraryFilters> }) {
  if (process.env.NODE_ENV !== "development" || process.env.SONGAPP_E2E_FIXTURES !== "1") notFound();
  const jar = await cookies();
  if (jar.get("songapp_test_session")?.value !== "editor") return <p>Acces interzis.</p>;
  const query = await searchParams;
  const filters = libraryFilterValues(
    query,
    parseLibraryFilters(jar.get(LIBRARY_FILTER_COOKIE)?.value) || { collection: "tineri" },
  );
  const songs = Array.from({ length: 180 }, (_, i) => ({
    id: `song-test-${i + 1}`,
    title: `Cântare test ${i + 1}`,
  }));
  return (
    <main className="card">
      <LibraryToolbar
        collections={[
          { id: "tineri", name: "Cântări tineri" },
          { id: "cor", name: "Cor" },
        ]}
        categories={[]}
        keys={[]}
        initialFilters={filters}
        defaultCollection="tineri"
        basePath="/test-fixtures/library"
      />
      <Link href="/test-fixtures">Deschide editorul test</Link>
      <SongsBulkList
        songs={filters.view === "all" ? songs : songs.slice(0, 50)}
        unpaginated={filters.view === "all"}
      />
    </main>
  );
}
