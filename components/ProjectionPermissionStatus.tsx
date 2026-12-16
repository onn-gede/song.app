"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
export function ProjectionPermissionStatus() {
  const [state, setState] = useState("unknown");
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    let active = true;
    let permission: PermissionStatus | undefined;
    const sync = async () => {
      try {
        const result = await navigator.permissions.query({
          name: "fullscreen",
          allowWithoutGesture: true,
        } as unknown as PermissionDescriptor);
        if (!active) return;
        if (permission) permission.onchange = null;
        permission = result;
        setState(result.state);
        result.onchange = () => {
          if (active) setState(result.state);
        };
      } catch {
        if (active) setState("unknown");
      }
    };
    setOrigin(location.origin);
    void sync();
    window.addEventListener("focus", sync);
    return () => {
      active = false;
      if (permission) permission.onchange = null;
      window.removeEventListener("focus", sync);
    };
  }, []);
  const granted = state === "granted";
  const unknown = state === "unknown";
  return (
    <Link
      href="/projection-setup"
      className={`projection-permission-status ${granted ? "is-ready" : unknown ? "is-unknown" : "is-denied"}`}
      title={`${origin} · ${granted ? "Chrome permite fullscreen automat în acest profil. Testul din asistent confirmă și ecranul ales." : unknown ? "Permisiunea nu poate fi verificată automat. Deschide testul de proiecție." : "Chrome nu acordă fullscreen automat în acest profil. Verifică configurarea și repornește complet Chrome."} Instalarea Windows nu este verificată direct de browser.`}
    >
      <span className="projection-permission-dot" aria-hidden="true" />
      {granted ? "Proiecție configurată" : unknown ? "Proiecție · verifică" : "Proiecție neconfigurată"}
    </Link>
  );
}
