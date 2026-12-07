"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
const AppLoaderContent = dynamic(() => import("./AppLoaderContent").then((m) => m.AppLoaderContent), {
  ssr: false,
  loading: () => null,
});
export function NavigationLoadingOverlay() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const timer = useRef<number | null>(null);
  const deadline = useRef(0);
  const scheduleHide = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        setVisible(false);
        timer.current = null;
        deadline.current = 0;
      },
      Math.max(0, deadline.current - Date.now()),
    );
  }, []);
  const show = useCallback(() => {
    deadline.current = Date.now() + 4000;
    setVisible(true);
    scheduleHide();
  }, [scheduleHide]);
  useEffect(() => {
    if (document.cookie.split(";").some((entry) => entry.trim() === "songapp_login_loader=1")) {
      document.cookie = "songapp_login_loader=; Max-Age=0; Path=/; SameSite=Lax";
      show();
    }
  }, [pathname, searchParams, show]);
  useEffect(() => {
    // Resume the same deadline after an effect remount; never leave a visible overlay without a timer.
    if (deadline.current > 0) scheduleHide();
    window.addEventListener("songapp:force-loader", show);
    const reset = () => {
      if (timer.current) window.clearTimeout(timer.current);
      deadline.current = 0;
      setVisible(false);
    };
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("songapp:force-loader", show);
      window.removeEventListener("pagehide", reset);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [show, scheduleHide]);
  return visible ? (
    <div className="app-global-loader navigation-loading-overlay" role="status" aria-live="polite">
      <AppLoaderContent />
    </div>
  ) : null;
}
