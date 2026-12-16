import Link from "next/link";
import type { GuestLibraryPage } from "@/lib/guest-library";
export function GuestLibrary({
  data,
  query = "",
  collection = "",
  basePath = "/biblioteca",
}: {
  data: GuestLibraryPage;
  query?: string;
  collection?: string;
  basePath?: string;
}) {
  const search = new URLSearchParams();
  if (query) search.set("q", query);
  if (collection) search.set("collection", collection);
  search.set("page", String(data.page));
  const current = `${basePath}?${search}`;
  const page = (n: number) => {
    const copy = new URLSearchParams(search);
    copy.set("page", String(n));
    return `${basePath}?${copy}`;
  };
  const pages = Math.max(1, Math.ceil(data.total / data.page_size));
  return (
    <main className="guest-library">
      <header>
        <Link href="/">← SongApp</Link>
        <h1>Biblioteca de cântări</h1>
        <p>Titluri și versuri din toate colecțiile active.</p>
      </header>
      <form method="get" action={basePath} role="search" className="guest-search">
        <label>
          Caută după titlu, versuri sau număr
          <input
            className="input"
            type="search"
            name="q"
            defaultValue={query}
            maxLength={160}
            placeholder="Caută o cântare…"
          />
        </label>
        <label>
          Colecție
          <select className="select" name="collection" defaultValue={collection}>
            <option value="">Toate colecțiile</option>
            {data.collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" type="submit">
          Caută
        </button>
        <Link href={basePath}>Resetează</Link>
      </form>
      <p className="muted small">
        {data.total} cântări · pagina {data.page} din {pages}
      </p>
      <div className="guest-song-list">
        {data.songs.map((song) => (
          <article key={song.id}>
            <Link
              href={`${basePath}/${song.id}?returnTo=${encodeURIComponent(current)}`}
              className="guest-song-title"
            >
              {song.title}
            </Link>
            <div className="guest-sources">
              {song.sources.map((source, i) => (
                <span key={`${source.collection_id}-${i}`}>
                  {source.notebook_number ? `Caiet ${source.notebook_number} · ` : ""}
                  {source.number ? `Nr. ${source.number} · ` : ""}
                  {source.collection}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
      {!data.songs.length ? <p>Nu am găsit cântări pentru această căutare.</p> : null}
      <nav className="guest-pagination" aria-label="Paginarea cântărilor">
        {data.page > 1 ? (
          <Link className="btn secondary" href={page(data.page - 1)}>
            ← Înapoi
          </Link>
        ) : null}
        {data.page < pages ? (
          <Link className="btn secondary" href={page(data.page + 1)}>
            Înainte →
          </Link>
        ) : null}
      </nav>
    </main>
  );
}
