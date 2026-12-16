"use client";
import { useState } from "react";
import { MeetingPrintDocument } from "@/components/MeetingPrintDocument";
import { ProgramCard } from "@/components/ProgramCard";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import type { ProgramItem } from "@/lib/meeting-state";
const ID = "11111111-1111-4111-8111-111111111111";
const song: ProgramItem = {
  id: "song-row",
  position: 1,
  item_type: "song",
  song_id: ID,
  custom_title: null,
  custom_text: null,
  selected_key: "D",
  selected_bpm: null,
  is_backup: false,
  notes: "Observații pentru copii și echipa de închinare",
  responsible_name: "Debi și Johnny",
  sources: [
    {
      source_id: ID,
      collection_id: ID,
      name: "Cântări tineri",
      short_code: "TINERI",
      color: "#28624c",
      number: "510",
    },
  ],
  songs: {
    id: ID,
    title: "Cânt Aleluia (lumină ești, comoară eternă și speranța inimii mele)",
    lyrics_text: "Primul vers cântat\nAl doilea vers cântat",
    default_key: "D",
    bpm: null,
    structure: "S1, S2, R, S3, R, S4, R, R",
    verse_count: 4,
    youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
};
const moment: ProgramItem = {
  ...song,
  id: "moment-row",
  song_id: null,
  songs: null,
  sources: [],
  custom_title: "Versete copii și un moment de rugăciune împreună",
  custom_text: "Copiii citesc versete.\nDetaliile momentului rămân lângă titlu.",
  moment_kind: "other",
  item_type: "text",
};
export function ProgramLayoutFixture({ publicOnly = false }: { publicOnly?: boolean }) {
  const [message, setMessage] = useState("");
  const rows = [
    moment,
    song,
    { ...song, id: "short-song", songs: { ...song.songs!, title: "O, vino azi, Emanuel!" } },
  ];
  const cards = (canManage: boolean) =>
    rows.map((item, index) => (
      <ProgramCard
        key={item.id}
        item={item}
        meetingId={ID}
        displayPosition={index}
        draggable
        canManage={canManage}
        onPointerStart={() => setMessage("Mutare prin mâner")}
        isDragging={false}
        isDropTarget={false}
        onMove={(direction) => setMessage(direction === "up" ? "Mutat mai sus" : "Mutat mai jos")}
        onTransfer={() => setMessage("Mutat în backup")}
        first={false}
        last={false}
        returnHref="/test-fixtures?screen=program-layout"
      />
    ));
  if (publicOnly)
    return (
      <main className="public-v48">
        <section className="meeting-v48">
          <h1>Editare program partajat</h1>
          <div className="program-list-v10">{cards(true)}</div>
          <div className="program-list-v10">{cards(false)}</div>
        </section>
      </main>
    );
  return (
    <WorkspaceShell sidebar={<p>SongApp test</p>}>
      <MeetingPrintDocument
        title="Program de verificare"
        date="2026-12-20T08:00:00Z"
        principal="Responsabil test"
        secondary={[]}
        items={rows}
      />
      <h1 className="print-hide">Program de verificare</h1>
      <p role="status">{message}</p>
      <div className="meeting-layout meeting-screen-layout meeting-v48">
        <section className="card print-card">
          <div className="program-board-v10">
            <section className="program-group">
              <div className="program-list-v10">{cards(true)}</div>
            </section>
          </div>
        </section>
      </div>
      <section className="public-v48">
        <div className="meeting-v48">
          <h2>Program public</h2>
          <div className="program-list-v10">{cards(false)}</div>
        </div>
      </section>
    </WorkspaceShell>
  );
}
