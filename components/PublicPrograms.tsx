"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";
export type PublicProgramPage = {
  total: number;
  page: number;
  pageSize: number;
  programs: {
    title: string;
    date: string;
    slug: string;
    phase: "planned" | "in_progress" | "finished";
    programKind?: "official" | "rehearsal";
  }[];
};
const phaseLabel = { planned: "Urmează", in_progress: "În curs", finished: "Încheiat" };
export function PublicPrograms({
  initial,
  failed = false,
}: {
  initial: PublicProgramPage;
  failed?: boolean;
}) {
  const [data, setData] = useState(initial),
    [error, setError] = useState(failed),
    [pending, setPending] = useState(false);
  async function go() {
    setPending(true);
    try {
      const { createPublicClient } = await import("@/lib/supabase/public");
      const { data, error } = await createPublicClient().rpc("list_public_programs_v66", {
        p_page: 1,
        p_page_size: 4,
      });
      if (error || !data) throw error;
      setData(data);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  const programs = data.programs.slice(0, 4).sort((a, b) => {
    const rank = { in_progress: 0, planned: 1, finished: 2 };
    return (
      rank[a.phase] - rank[b.phase] ||
      (a.phase === "finished"
        ? Date.parse(b.date) - Date.parse(a.date)
        : Date.parse(a.date) - Date.parse(b.date))
    );
  });
  return (
    <section className="welcome-public" aria-labelledby="welcome-programs-heading">
      <div className="welcome-public-heading">
        <span className="welcome-section-icon">
          <Icon name="calendar" size={21} />
        </span>
        <div>
          <span className="welcome-kicker">Pentru întreaga biserică</span>
          <h2 id="welcome-programs-heading">Programe publice</h2>
        </div>
      </div>
      <p className="welcome-description">
        Urmărește ordinea întâlnirilor și cântările pregătite. Deschide un program fără să te autentifici.
      </p>
      {error ? (
        <div className="welcome-empty" role="status">
          <Icon name="calendar" size={28} />
          <strong>Programele nu pot fi încărcate momentan.</strong>
          <p>Poți încerca din nou în câteva momente.</p>
          <button className="btn secondary" disabled={pending} onClick={go}>
            Încearcă din nou
          </button>
        </div>
      ) : !programs.length ? (
        <div className="welcome-empty">
          <Icon name="calendar" size={30} />
          <strong>Ne pregătim pentru următoarea întâlnire.</strong>
          <p>Programele vor apărea aici după publicare.</p>
        </div>
      ) : (
        <div className="welcome-program-list" aria-busy={pending}>
          {programs.map((m, index) => {
            const date = new Date(m.date);
            return (
              <Link
                prefetch={false}
                key={m.slug}
                href={`/program/${encodeURIComponent(m.slug)}`}
                className={`welcome-program${m.phase === "in_progress" ? " is-live" : ""}${m.phase === "finished" ? " is-past" : ""}`}
              >
                <time className="welcome-date" dateTime={m.date}>
                  <strong>
                    {date.toLocaleDateString("ro-RO", { day: "2-digit", timeZone: "Europe/Bucharest" })}
                  </strong>
                  <span>
                    {date
                      .toLocaleDateString("ro-RO", { month: "short", timeZone: "Europe/Bucharest" })
                      .replace(".", "")}
                  </span>
                </time>
                <div className="welcome-program-copy">
                  <div className="welcome-program-status">
                    <span className={`welcome-phase phase-${m.phase}`}>
                      {m.phase === "in_progress" ? <i /> : null}
                      {m.phase === "finished" ? "Ultimul program" : phaseLabel[m.phase]}
                    </span>
                    <span
                      className={`welcome-phase program-kind-badge ${m.programKind === "rehearsal" ? "is-rehearsal" : "is-official"}`}
                    >
                      {m.programKind === "rehearsal" ? "Repetiție" : "Oficial"}
                    </span>
                    {data.page === 1 && index === 0 && m.phase !== "finished" ? (
                      <span className="welcome-next">Programul echipei</span>
                    ) : null}
                  </div>
                  <h3>{m.title}</h3>
                  <span className="welcome-program-time">
                    {date.toLocaleDateString("ro-RO", { weekday: "long", timeZone: "Europe/Bucharest" })}
                    <span aria-hidden="true"> · </span>
                    {date.toLocaleTimeString("ro-RO", {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "Europe/Bucharest",
                    })}{" "}
                    · {date.toLocaleDateString("ro-RO", { year: "numeric", timeZone: "Europe/Bucharest" })}
                  </span>
                </div>
                <span className="welcome-open" aria-hidden="true">
                  <Icon name="arrow" size={19} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
      <div className="welcome-public-note">
        <Icon name="check" size={16} />
        <span>Acces liber la programele publicate.</span>
      </div>
    </section>
  );
}
