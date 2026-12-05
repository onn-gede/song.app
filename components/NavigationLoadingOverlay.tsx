"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AppLoaderContent } from "./AppLoaderContent";
export function NavigationLoadingOverlay() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const timer = useRef<number | null>(null);
  function show() {
    if (timer.current) window.clearTimeout(timer.current);
    setVisible(true);
    timer.current = window.setTimeout(() => {
      setVisible(false);
      timer.current = null;
    }, 4000);
  }
  useEffect(() => {
    if (document.cookie.split(";").some((entry) => entry.trim() === "songapp_login_loader=1")) {
      document.cookie = "songapp_login_loader=; Max-Age=0; Path=/; SameSite=Lax";
      show();
    }
  }, [pathname, searchParams]);
  useEffect(() => {
    window.addEventListener("songapp:force-loader", show);
    const reset = () => {
      if (timer.current) window.clearTimeout(timer.current);
      setVisible(false);
    };
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("songapp:force-loader", show);
      window.removeEventListener("pagehide", reset);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);
  return visible ? (
    <div className="app-global-loader navigation-loading-overlay" role="status" aria-live="polite">
      <AppLoaderContent />
    </div>
  ) : null;
}
