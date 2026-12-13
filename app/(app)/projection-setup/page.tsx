import { ProjectionSetupWizard } from "@/components/ProjectionSetupWizard";
export default function ProjectionSetupPage() {
  return (
    <main className="projection-setup-page">
      <div className="page-heading-v44">
        <div>
          <div className="eyebrow">Setări pentru acest PC</div>
          <h1>Configurare proiecție</h1>
          <p>Asistent pentru Chrome pe Windows · fără comenzi de copiat.</p>
        </div>
      </div>
      <ProjectionSetupWizard />
    </main>
  );
}
