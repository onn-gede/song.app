"use client";
import { useEffect, useState } from "react";
import { DEFAULT_FREESHOW_URL, freeShowConnectorHealthUrl } from "@/lib/freeshow-local";
type State = { kind: "idle" | "checking" | "online" | "offline"; message: string };
export function FreeShowConnectorStatus() {
  const [enabled, setEnabled] = useState(false),
    [retry, setRetry] = useState(0),
    [state, setState] = useState<State>({
      kind: "idle",
      message:
        "Neverificat. Apasă doar pe PC-ul unde rulează conectorul FreeShow. Browserul poate cere acces la aplicațiile locale.",
    });
  useEffect(() => {
    if (!enabled) return;
    let active = true,
      busy = false;
    let controller: AbortController | null = null;
    const check = async () => {
      if (busy || document.hidden) return;
      busy = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 2500);
      try {
        const response = await fetch(
          freeShowConnectorHealthUrl(localStorage.getItem("songapp:freeshow-url") || DEFAULT_FREESHOW_URL),
          {
            cache: "no-store",
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw Error();
        const result = await response.json();
        if (!result.ok) throw Error();
        if (active)
          setState({
            kind: "online",
            message: `Conector activ. ${result.freeshowConnected === false ? "FreeShow nu răspunde încă." : "FreeShow este disponibil."}`,
          });
      } catch {
        if (active) {
          setEnabled(false);
          setState({
            kind: "offline",
            message:
              "Conector indisponibil pe acest dispozitiv sau acces local nepermis. Apasă pentru a verifica din nou.",
          });
        }
      } finally {
        clearTimeout(timeout);
        busy = false;
      }
    };
    void check();
    const timer = setInterval(() => void check(), 15000);
    const refresh = () => void check();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      controller?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled, retry]);
  return (
    <button
      type="button"
      className={`workspace-connector-status ${state.kind}`}
      data-status={state.message}
      title={state.message}
      aria-label={`FreeShow Sync: ${state.message}`}
      onClick={() => {
        setState({ kind: "checking", message: "Verific conectorul de pe acest dispozitiv…" });
        setEnabled(true);
        setRetry((value) => value + 1);
      }}
    >
      <span className="workspace-connector-dot" aria-hidden="true" />
      <span>
        FreeShow Sync ·{" "}
        {state.kind === "idle"
          ? "verifică"
          : state.kind === "online"
            ? "activ"
            : state.kind === "offline"
              ? "indisponibil"
              : "verificare…"}
      </span>
    </button>
  );
}
