"use client";
import { useEffect, useRef, type Dispatch, type SetStateAction, type RefObject } from "react";
import { requestProjectionFullscreen, projectionFullscreenFailure } from "@/lib/projection-fullscreen";
import type { ProjectionLayout } from "@/lib/projection-session";
type Setter<T> = Dispatch<SetStateAction<T>>;
export function useProjectionOutput({
  enabled,
  channel,
  index,
  total,
  title,
  flash,
  previewText = "",
  previewLayout,
  setIndex,
  setFlash,
  setFontScale,
  shell,
}: {
  enabled: boolean;
  channel?: string;
  index: number;
  total: number;
  title: string;
  flash: boolean;
  previewText?: string;
  previewLayout?: ProjectionLayout;
  setIndex: Setter<number>;
  setFlash: Setter<boolean>;
  setFontScale: Setter<number>;
  shell: RefObject<HTMLDivElement | null>;
}) {
  const current = useRef({ index, total, title, flash, previewText, previewLayout });
  useEffect(() => {
    current.current = { index, total, title, flash, previewText, previewLayout };
  }, [index, total, title, flash, previewText, previewLayout]);
  const broadcast = useRef<BroadcastChannel | null>(null);
  const fullscreenStarted = useRef("");
  useEffect(() => {
    if (!enabled || !channel) return;
    const publish = (type = "state", reason = "") => {
      const message = {
        source: "songapp-projection",
        channel,
        type,
        reason,
        fullscreen: !!document.fullscreenElement,
        ...current.current,
      };
      broadcast.current?.postMessage(message);
      try {
        window.opener?.postMessage(message, window.location.origin);
      } catch {}
    };
    const handle = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      const message = value as Record<string, unknown>;
      if (message.channel !== channel) return;
      const clamp = (n: number) => Math.max(0, Math.min(current.current.total - 1, n));
      if (message.type === "next") setIndex((value) => clamp(value + 1));
      if (message.type === "previous") setIndex((value) => clamp(value - 1));
      if (message.type === "first") setIndex(0);
      if (message.type === "last") setIndex(clamp(current.current.total - 1));
      if (message.type === "go" && Number.isInteger(message.value)) setIndex(clamp(Number(message.value)));
      if (message.type === "smaller") setFontScale((value) => Math.max(60, value - 5));
      if (message.type === "larger") setFontScale((value) => Math.min(100, value + 5));
      if (message.type === "ack") setFlash(false);
      if (message.type === "close") window.close();
      if (message.type === "request-state") publish();
      if (message.type === "fullscreen") {
        void requestProjectionFullscreen()
          .then(() => publish())
          .catch(async () => publish("fullscreen-error", await projectionFullscreenFailure()));
      }
    };
    try {
      const bus = new BroadcastChannel(`songapp-projection-${channel}`);
      bus.onmessage = (e) => handle(e.data);
      broadcast.current = bus;
    } catch {}
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.source === "songapp-projection") handle(e.data);
    };
    let enteredFullscreen = !!document.fullscreenElement;
    const onFullscreen = () => {
      if (document.fullscreenElement) {
        enteredFullscreen = true;
        publish();
      } else if (enteredFullscreen) window.close();
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    const onUnload = () => publish("closed");
    window.addEventListener("message", onMessage);
    window.addEventListener("beforeunload", onUnload);
    publish();
    if (
      new URLSearchParams(location.search).get("autofullscreen") === "1" &&
      fullscreenStarted.current !== channel
    ) {
      fullscreenStarted.current = channel;
      void requestProjectionFullscreen()
        .then(() => publish())
        .catch(async () => publish("fullscreen-error", await projectionFullscreenFailure()));
    }
    const timer = setInterval(() => publish(), 2500);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("message", onMessage);
      clearInterval(timer);
      window.removeEventListener("beforeunload", onUnload);
      broadcast.current?.close();
      broadcast.current = null;
    };
  }, [enabled, channel, setIndex, setFontScale, setFlash, shell]);
  useEffect(() => {
    if (!enabled || !channel) return;
    const message = {
      source: "songapp-projection",
      channel,
      type: "state",
      fullscreen: !!document.fullscreenElement,
      index,
      total,
      title,
      flash,
      previewText,
      previewLayout,
    };
    broadcast.current?.postMessage(message);
    try {
      window.opener?.postMessage(message, window.location.origin);
    } catch {}
  }, [enabled, channel, index, total, title, flash, previewText, previewLayout]);
}
