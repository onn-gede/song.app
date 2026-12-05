"use client";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
export function SongSavedSignal() {
  const params = useSearchParams();
  const saved = params.get("lyrics_saved");
  useEffect(() => {
    if (!saved || !/^[0-9a-f-]{36}\.\d+$/i.test(saved)) return;
    const message = { type: "lyrics-saved", songId: saved.split(".")[0], saved };
    try {
      const channel = new BroadcastChannel("songapp-song-updates");
      channel.postMessage(message);
      channel.close();
    } catch {}
    try {
      localStorage.setItem("songapp:lyrics-saved", JSON.stringify(message));
    } catch {}
    const url = new URL(window.location.href);
    url.searchParams.delete("lyrics_saved");
    window.history.replaceState(window.history.state, "", url);
  }, [saved]);
  return null;
}
