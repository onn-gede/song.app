"use client";
import { useState } from "react";
import { launchProjection, useProjectionSession, type ProjectionScreen } from "@/lib/projection-session";

type ScreenChoice = ProjectionScreen & { label: string; current: boolean };
const steps = ["Acest calculator", "Configurare Windows", "Ecrane", "Test proiecție"];

export function ProjectionSetupWizard() {
  const [step, setStep] = useState(0);
  const [origin, setOrigin] = useState("");
  const [permission, setPermission] = useState("Neverificat");
  const [browser, setBrowser] = useState("");
  const [screens, setScreens] = useState<ScreenChoice[]>([]);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const session = useProjectionSession();
  const testing = session?.href === "/projection-test";

  async function inspectPermission() {
    setError("");
    setBusy(true);
    setOrigin(window.location.origin);
    const ua = navigator.userAgent;
    setBrowser(
      /Windows/.test(ua) && /Chrome\//.test(ua) && !/Edg\//.test(ua)
        ? "Chrome pe Windows detectat."
        : "Configurarea descărcabilă este pentru Chrome pe Windows. Deschide această pagină în Chrome pe PC-ul de proiecție.",
    );
    try {
      const result = await navigator.permissions.query({
        name: "fullscreen",
        allowWithoutGesture: true,
      } as unknown as PermissionDescriptor);
      setPermission(result.state === "granted" ? "Permis" : "Neacordat");
    } catch {
      setPermission("Browserul nu poate verifica permisiunea. Folosește testul de la ultimul pas.");
    } finally {
      setBusy(false);
    }
  }

  async function inspectScreens() {
    setError("");
    setBusy(true);
    try {
      const getDetails = (
        window as Window & {
          getScreenDetails?: () => Promise<{
            screens: Array<ProjectionScreen & { label?: string }>;
            currentScreen: ProjectionScreen;
          }>;
        }
      ).getScreenDetails;
      if (!getDetails)
        throw new Error("Browserul nu oferă detectarea ecranelor. Folosește Chrome pe desktop.");
      const details = await getDetails.call(window);
      const choices = details.screens.map((screen, index) => ({
        left: screen.left,
        top: screen.top,
        width: screen.width,
        height: screen.height,
        label: screen.label || `Ecran ${index + 1}`,
        current: screen === details.currentScreen,
      }));
      setScreens(choices);
      setSelected(
        Math.max(
          0,
          choices.findIndex((screen) => !screen.current),
        ),
      );
    } catch {
      setScreens([]);
      setError(
        "Nu am putut detecta ecranele. Permite administrarea ecranelor în Chrome și alege Win+P → Extindere în Windows. Poți continua cu un test într-o fereastră separată.",
      );
    } finally {
      setBusy(false);
    }
  }

  function testProjection() {
    setError("");
    try {
      launchProjection("/projection-test", screens[selected]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Proiecția nu a putut fi deschisă.");
    }
  }

  return (
    <section className="card projection-setup" aria-label="Asistent de configurare proiecție">
      <p className="muted">
        Configurarea este pentru acest PC și acest cont Windows. Se face o singură dată pe fiecare PC folosit
        la proiecție.
      </p>
      <ol className="projection-setup-steps" aria-label="Pași de configurare">
        {steps.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}>
            <span>{index + 1}</span> {label}
          </li>
        ))}
      </ol>
      <div className="projection-setup-content" aria-live="polite">
        <h2>{steps[step]}</h2>
        {step === 0 ? (
          <>
            <p>
              SongApp rulează în browser pe orice PC. Proiecția automată fără bare necesită permisiuni locale
              în Chrome. Pe calculatoarele folosite doar pentru consultare sau editare nu trebuie configurat
              nimic.
            </p>
            <p>Fără configurare poți folosi proiecția separat și apăsa F11 în fereastra proiectată.</p>
            <button
              type="button"
              className="btn secondary"
              disabled={busy}
              onClick={() => void inspectPermission()}
            >
              Verifică acest browser
            </button>
            {browser ? (
              <p>
                {browser}
                {origin ? ` Adresa verificată: ${origin}. Permisiunea este pentru acest profil Chrome.` : ""}
              </p>
            ) : null}
            <p>
              Fullscreen automat: <strong>{permission}</strong>
            </p>
            <small>
              „Permis” verifică permisiunea. Numai testul final confirmă că proiecția a intrat efectiv în
              fullscreen.
            </small>
          </>
        ) : step === 1 ? (
          <>
            <p>
              Descarcă pachetul mic de configurare pe PC-ul de proiecție, extrage toate fișierele și deschide{" "}
              <strong>START-CONFIGURARE.cmd</strong>. Asistentul Windows are butoane Înainte și Configurează.
            </p>
            <a className="btn" href="/downloads/SongApp-Proiectie-Windows.zip" download>
              Descarcă asistentul Windows
            </a>
            <p>
              Windows va cere drepturi de administrator la configurare. Permisiunile sunt adăugate pentru
              contul Windows care a pornit asistentul, inclusiv dacă administratorul folosește alt cont pentru
              confirmare.
            </p>
            <p>
              Sunt permise doar adresele SongApp publicată și locală. Asistentul nu instalează un serviciu și
              nu modifică versurile sau baza de date. Include și butonul{" "}
              <strong>Anulează configurarea</strong>.
            </p>
            <p>
              După configurare, închide complet Chrome și redeschide SongApp. Chrome poate afișa „Gestionat de
              organizația dvs.” din cauza acestor politici locale.
            </p>
            <details>
              <summary>Adresele pentru care se acordă permisiunile</summary>
              <ul>
                <li>https://songappbcb.netlify.app</li>
                <li>http://localhost:3000</li>
                <li>http://127.0.0.1:3000</li>
              </ul>
            </details>
          </>
        ) : step === 2 ? (
          <>
            <p>
              Conectează proiectorul și alege <strong>Win+P → Extindere</strong>. Detectarea cere permisiunea
              browserului doar când apeși butonul de mai jos.
            </p>
            <button
              type="button"
              className="btn secondary"
              disabled={busy}
              onClick={() => void inspectScreens()}
            >
              Detectează ecranele
            </button>
            {screens.length ? (
              <fieldset className="projection-setup-screens">
                <legend>Ecranul pentru test</legend>
                {screens.map((screen, index) => (
                  <label key={`${screen.left}:${screen.top}`}>
                    <input
                      type="radio"
                      name="projection-test-screen"
                      checked={selected === index}
                      onChange={() => setSelected(index)}
                    />
                    {screen.label} · {screen.width}×{screen.height}
                    {screen.current ? " · ecranul curent" : " · ecran secundar"}
                  </label>
                ))}
              </fieldset>
            ) : null}
            {screens.length === 1 ? (
              <p>
                Este detectat un singur ecran. Pentru afișare separată verifică legătura proiectorului și
                modul Extindere.
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p>
              Testul deschide o proiecție neagră cu text de verificare. Comenzile rămân pe această pagină. Nu
              folosește și nu modifică nicio cântare.
            </p>
            <button type="button" className="btn" disabled={!!session && !testing} onClick={testProjection}>
              Pornește testul de proiecție
            </button>
            {session && !testing ? <p>Închide proiecția curentă înainte de test.</p> : null}
            <p role="status">
              {testing
                ? session.fullscreen
                  ? "Test reușit: fullscreen real confirmat. Verifică și că imaginea este pe ecranul dorit."
                  : session.error
                    ? "Test nereușit: fullscreen automat nu a fost confirmat. Revino la configurare și repornește complet Chrome."
                    : "Se verifică fereastra proiectată…"
                : "Testul nu este pornit."}
            </p>
            <p>
              Închide testul din comenzile sursă sau apasă Esc în proiecție. Apoi folosește Shift+F5 pentru
              slide integral și Shift+F6 pentru 2×2.
            </p>
            <p className="muted small">
              Dacă o politică a organizației blochează fullscreen, asistentul nu o elimină. Verifică
              rezultatul în chrome://policy cu administratorul PC-ului.
            </p>
          </>
        )}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <nav className="projection-setup-actions" aria-label="Navigare asistent">
        <button
          type="button"
          className="btn secondary"
          disabled={step === 0 || busy}
          onClick={() => {
            setError("");
            setStep(step - 1);
          }}
        >
          Înapoi
        </button>
        {step < 3 ? (
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              setError("");
              setStep(step + 1);
            }}
          >
            Înainte
          </button>
        ) : (
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              setError("");
              setStep(0);
            }}
          >
            Reia verificarea
          </button>
        )}
      </nav>
    </section>
  );
}
