"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export function usePresentationUpdates(
  songId: string,
  live: boolean,
  versionUrl?: string,
  initialVersion = "",
) {
  const router = useRouter();
  useEffect(() => {
    let timer: number | undefined;
    const receive = (value: { type?: string; songId?: string }) => {
      if (value?.type !== "lyrics-saved" || (!live && value.songId !== songId)) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => router.refresh(), 80);
    };
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel("songapp-song-updates");
      channel.onmessage = (e) => receive(e.data);
    } catch {}
    const storage = (e: StorageEvent) => {
      if (e.key !== "songapp:lyrics-saved" || !e.newValue) return;
      try {
        receive(JSON.parse(e.newValue));
      } catch {}
    };
    window.addEventListener("storage", storage);
    return () => {
      clearTimeout(timer);
      channel?.close();
      window.removeEventListener("storage", storage);
    };
  }, [songId, live, router]);
  useEffect(() => {
    if (!live || !versionUrl) return;
    let active = true,
      busy = false,
      version = initialVersion;
    const controller = new AbortController();
    const update = async () => {
      if (!active || busy || document.hidden) return;
      busy = true;
      try {
        const response = await fetch(versionUrl, {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
        });
        if (!active) return;
        if ([401, 403, 404].includes(response.status)) {
          active = false;
          router.refresh();
          return;
        }
        if (!response.ok) return;
        const data = await response.json();
        if (typeof data.version === "string" && data.version !== version) {
          version = data.version;
          router.refresh();
        }
      } catch {
      } finally {
        busy = false;
      }
    };
    void update();
    const timer = setInterval(update, 15000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [live, versionUrl, initialVersion, router]);
}
