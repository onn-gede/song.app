import Link from "next/link";
import type { GuestSong } from "@/lib/guest-library";
export function GuestSongView({
  song,
  backHref,
}: {
  song: GuestSong & { sections: string[]; lyrics: string | null };
  backHref: string;
}) {
  const sections = song.sections.filter((text) => text.trim());
  const texts = sections.length ? sections : (song.lyrics || "").split(/\n\s*\n/).filter(Boolean);
  return (
    <main className="guest-library guest-song">
      <Link href={backHref}>← Înapoi la cântări</Link>
      <h1>{song.title}</h1>
      <div className="guest-sources">
        {song.sources.map((source, i) => (
          <span key={i}>
            {source.notebook_number ? `Caiet ${source.notebook_number} · ` : ""}
            {source.number ? `Nr. ${source.number} · ` : ""}
            {source.collection}
          </span>
        ))}
      </div>
      <div className="guest-lyrics">
        {texts.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
        {!texts.length ? <p>Versurile nu sunt încă disponibile.</p> : null}
      </div>
    </main>
  );
}
