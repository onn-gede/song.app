import Link from "next/link";
import { Suspense } from "react";
import { requireProfile, canEdit } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { UsageRefresh } from "@/components/UsageRefresh";
import { CreateMeetingModal } from "@/components/CreateMeetingModal";
import {
  DashboardProgram,
  DashboardStats,
  DashboardRecentPrograms,
  DashboardRecentSongs,
} from "@/components/DashboardSections";
export default async function DashboardPage() {
  const { profile } = await requireProfile();
  const editable = canEdit(profile.role);
  const firstName = String(profile.full_name || "").split(/\s+/)[0];
  return (
    <div className="dashboard-v44">
      <UsageRefresh />
      <div className="page-heading-v44">
        <div>
          <div className="eyebrow">Bine ai revenit{firstName ? `, ${firstName}` : ""}</div>
          <h1>Pregătim următorul program?</h1>
          <p>Cântările, colecțiile și întâlnirile echipei, într-un singur loc.</p>
        </div>
        {editable ? <CreateMeetingModal /> : null}
      </div>
      <div className="dashboard-feature-grid">
        <Suspense fallback={<section className="next-program-feature" aria-label="Programul echipei" />}>
          <DashboardProgram />
        </Suspense>
        <Link href="/songs" className="library-feature-card">
          <span className="feature-icon">
            <Icon name="search" size={25} />
          </span>
          <h2>Găsește cântarea potrivită.</h2>
          <p>Caută după titlu, versuri sau număr și filtrează după colecție și tematică.</p>
          <span className="text-link-v44">
            Explorează biblioteca
            <Icon name="arrow" size={17} />
          </span>
        </Link>
      </div>
      <Suspense fallback={null}>
        <DashboardStats />
      </Suspense>
      <div className="dashboard-lists-v44">
        <Suspense fallback={null}>
          <DashboardRecentPrograms />
        </Suspense>
        <Suspense fallback={null}>
          <DashboardRecentSongs />
        </Suspense>
      </div>
      {editable ? (
        <Link className="dashboard-import-banner" href="/import">
          <span className="feature-icon">
            <Icon name="upload" />
          </span>
          <span>
            <strong>Ai descoperit o cântare nouă?</strong>
            <small>Importă dintr-un link, fișier sau text. Verifică versurile, apoi alege colecția.</small>
          </span>
          <span className="text-link-v44">
            Importă o cântare
            <Icon name="arrow" size={18} />
          </span>
        </Link>
      ) : null}
    </div>
  );
}
