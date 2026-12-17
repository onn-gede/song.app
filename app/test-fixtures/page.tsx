import { ProjectionPermissionStatus } from "@/components/ProjectionPermissionStatus";
import { ImportLinkWizard } from "@/components/ImportLinkWizard";
import { ProgramLayoutFixture } from "./ProgramLayoutFixture";
import { CollectionImportFields } from "@/components/CollectionImportFields";
import { SongSourceEditor } from "@/components/SongSourceEditor";
import { RecentUsageIcon } from "@/components/RecentUsageIcon";
import { ProjectionSetupWizard } from "@/components/ProjectionSetupWizard";
import { NativityNote, FestiveBrandMark } from "@/components/NativityDecor";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { PublicPrograms } from "@/components/PublicPrograms";
import { CreateMeetingModal } from "@/components/CreateMeetingModal";
import { GuestLibraryEntry } from "@/components/GuestLibraryEntry";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { SongPresentation } from "@/components/SongPresentation";
import { SongSectionsEditor } from "@/components/SongSectionsEditor";
import { LyricsSaveForm } from "@/components/LyricsSaveForm";
import { saveFixtureLyrics } from "./fixture-action";
import { FreeShowConnectorStatus } from "@/components/FreeShowConnectorStatus";
import { PresentationPdfViewer } from "@/components/PresentationPdfViewer";
import { PresentationLaunchButton } from "@/components/PresentationLaunchButton";
const ID = "11111111-1111-4111-8111-111111111111";
export default async function FixturePage({
  searchParams,
}: {
  searchParams: Promise<{ screen?: string; projection?: string; channel?: string; sample?: string }>;
}) {
  if (process.env.NODE_ENV !== "development" || process.env.SONGAPP_E2E_FIXTURES !== "1") notFound();
  const jar = await cookies();
  if (jar.get("songapp_test_session")?.value !== "editor") return <p>Acces interzis.</p>;
  const text = decodeURIComponent(jar.get("songapp_test_text")?.value || "Primul vers\nAl doilea vers");
  const revision = jar.get("songapp_test_revision")?.value || "0";
  const query = await searchParams;
  if (query.screen === "projection-permission") return <ProjectionPermissionStatus />;
  if (query.screen === "link-reader") return <ImportLinkWizard collections={[]} />;
  if (query.screen === "program-layout") return <ProgramLayoutFixture />;
  if (query.screen === "public-program-layout") return <ProgramLayoutFixture publicOnly />;
  if (query.screen === "import-fields")
    return (
      <main className="card">
        <form>
          <CollectionImportFields
            collections={[
              { id: ID, name: "Cor", short_code: "COR" },
              { id: "22222222-2222-4222-8222-222222222222", name: "Cântări tineri", short_code: "TINERI" },
            ]}
            notebooks={{ [ID]: [1, 2, 7] }}
          />
          <button type="submit">Salvează test</button>
        </form>
      </main>
    );
  if (query.screen === "source-editor")
    return (
      <main className="card">
        <SongSourceEditor
          songId={ID}
          source={{ id: ID, collection_id: ID, song_number: "1b", notebook_number: 2 }}
          collections={[{ id: ID, name: "Cor", short_code: "COR" }]}
          suggestions={{}}
        />
      </main>
    );
  if (query.screen === "projection-setup")
    return (
      <main>
        <ProjectionSetupWizard />
      </main>
    );
  if (query.screen === "usage")
    return (
      <RecentUsageIcon
        usage={{
          song_id: ID,
          title: "Cântare test",
          last_used_at: "2026-12-01T10:00:00Z",
          last_meeting_title: "Repetiție test",
          times_used: 2,
        }}
      />
    );
  if (query.screen === "nativity")
    return (
      <WorkspaceShell
        sidebar={
          <>
            <FestiveBrandMark className="workspace-brand-mark" size={25} />
            <NativityNote />
          </>
        }
      >
        <h1>Biblioteca echipei</h1>
        <NativityNote />
      </WorkspaceShell>
    );
  if (query.screen === "public-retry")
    return <PublicPrograms initial={{ total: 0, page: 1, pageSize: 4, programs: [] }} failed />;
  if (query.screen === "create-program") return <CreateMeetingModal />;
  if (query.screen === "guest-entry") return <GuestLibraryEntry />;
  if (query.screen === "launch-local")
    return <PresentationLaunchButton href="/test-fixtures?screen=projection&sample=1" />;
  if (query.screen === "launch")
    return <PresentationLaunchButton href="/test-fixtures?screen=projection&sample=1" localOnTouch={false} />;
  if (query.screen === "pdf")
    return (
      <PresentationPdfViewer
        title="PDF de test"
        url="/test-fixtures/pdf"
        frameHref="/test-fixtures?screen=pdf"
        projectionMode={query.projection === "1"}
        controlChannel={query.channel}
      />
    );
  if (query.screen === "connector")
    return (
      <main>
        <FreeShowConnectorStatus />
      </main>
    );
  if (query.screen === "projection")
    return (
      <SongPresentation
        songId={ID}
        title="Cântare test"
        slides={(query.sample === "1"
          ? [
              "Slavă Domnului\nÎn veci Amin",
              "Primul vers al cântării\nAl doilea vers\nÎncă un rând pentru test\nNe închinăm cu bucurie\nUn alt vers din strofă\nCu pace și speranță\nDin inimă cântăm\nHar și îndurare\nAmin",
              "Un refren\nPentru toți\nCântăm împreună",
            ]
          : text.split("\n\n")
        ).map((content, index) => ({
          id: String(index),
          label: `Strofa ${index + 1}`,
          content,
          lyricsOnly: true,
        }))}
        lyricsOnly
        live
        versionUrl="/test-fixtures/version"
        initialVersion={revision}
        projectionMode={query.projection === "1"}
        controlChannel={query.channel}
      />
    );
  const editor = (
    <div className="card">
      <h1>Editor izolat</h1>
      <div data-song-presentation="/test-fixtures?screen=projection">
        <button type="button">Selectează cântarea test</button>
      </div>
      <LyricsSaveForm action={saveFixtureLyrics} mobileReturnHref="/test-fixtures/library">
        <input type="hidden" name="song_id" value={ID} />
        <input type="hidden" name="expected_revision" value={revision} />
        <label>
          Titlu
          <input className="input" name="title" defaultValue="Cântare test" />
        </label>
        <SongSectionsEditor
          sections={[{ section_type: "verse", section_label: "Strofa 1", content: text }]}
        />
        <button className="btn lyrics-desktop-save" type="submit">
          Salvează versurile
        </button>
      </LyricsSaveForm>
    </div>
  );
  return query.screen === "workspace-editor" ? (
    <WorkspaceShell sidebar={<p>SongApp test</p>}>{editor}</WorkspaceShell>
  ) : (
    <main>{editor}</main>
  );
}
