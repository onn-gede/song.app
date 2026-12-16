"use client";
import { useSyncExternalStore } from "react";
export type ProjectionScreen = { left: number; top: number; width: number; height: number };
export type ProjectionLayout = { width: number; height: number; fontSize: number };
export type ProjectionSession = {
  channel: string;
  href: string;
  index: number;
  total: number;
  title: string;
  flash: boolean;
  error: string;
  ready: boolean;
  fullscreen?: boolean;
  previewText?: string;
  previewLayout?: ProjectionLayout;
};
let state: ProjectionSession | null = null;
let popup: Window | null = null;
let broadcast: BroadcastChannel | null = null;
let heartbeat: ReturnType<typeof setInterval> | undefined;
let lastReply = 0;
const STORAGE_KEY = "songapp:projection-session-v115";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const snapshot = () => state;
const serverSnapshot = () => null;
function update(value: ProjectionSession | null) {
  if (JSON.stringify(state) === JSON.stringify(value)) return;
  state = value;
  try {
    if (value) {
      const { previewText: _, previewLayout: __, ...metadata } = value;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(metadata));
    } else sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
  for (const listener of listeners) listener();
}
function connect() {
  if (!state) return;
  lastReply = Date.now();
  try {
    broadcast = new BroadcastChannel(`songapp-projection-${state.channel}`);
    broadcast.onmessage = (e) => receive(e.data);
  } catch {
    broadcast = null;
  }
  clearInterval(heartbeat);
  heartbeat = setInterval(() => {
    if (popup?.closed && Date.now() - lastReply > 4000) {
      closeProjection();
      return;
    }
    if (!popup && Date.now() - lastReply > 20000 && !document.hidden) {
      closeProjection();
      return;
    }
    sendProjection("request-state");
  }, 1500);
  sendProjection("request-state");
}
export function restoreProjectionSession() {
  if (state || new URLSearchParams(location.search).get("projection") === "1") return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null") as ProjectionSession | null;
    if (
      saved &&
      /^[a-z0-9-]{1,100}$/i.test(saved.channel) &&
      new URL(saved.href, location.href).origin === location.origin
    ) {
      update({ ...saved, ready: false, fullscreen: false, error: "" });
      connect();
    }
  } catch {}
}
export function useProjectionSession() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
export function sendProjection(type: string, value?: number) {
  if (!state) return;
  const message = {
    source: "songapp-projection",
    channel: state.channel,
    id: crypto.randomUUID(),
    type,
    value,
  };
  if (broadcast) broadcast.postMessage(message);
  else popup?.postMessage(message, window.location.origin);
}
export function closeProjection() {
  sendProjection("close");
  popup?.close();
  popup = null;
  broadcast?.close();
  broadcast = null;
  clearInterval(heartbeat);
  update(null);
}
export function launchProjection(href: string, screen?: ProjectionScreen) {
  const destination = new URL(href, window.location.href);
  if (destination.origin !== window.location.origin) throw Error("Proiecția trebuie să fie în SongApp.");
  if (popup && !popup.closed && state?.href === href) {
    sendProjection("first");
    popup.focus();
    return;
  }
  const channel = crypto.randomUUID();
  destination.searchParams.set("projection", "1");
  destination.searchParams.set("channel", channel);
  destination.searchParams.set("autofullscreen", "1");
  if (screen) {
    destination.searchParams.set("screenLeft", String(screen.left));
    destination.searchParams.set("screenTop", String(screen.top));
  }
  const features = screen
    ? `popup=yes,left=${Math.round(screen.left)},top=${Math.round(screen.top)},width=${Math.max(320, Math.round(screen.width))},height=${Math.max(320, Math.round(screen.height))}`
    : "popup=yes,width=1280,height=800";
  const next = window.open(destination.toString(), `songapp-presentation-${channel}`, features);
  if (!next) throw Error("Browserul a blocat proiecția. Permite ferestrele pop-up pentru SongApp.");
  closeProjection();
  popup = next;
  update({ channel, href, index: 0, total: 0, title: "Proiecție", flash: false, error: "", ready: false });
  connect();
  try {
    if (screen) {
      next.moveTo(screen.left, screen.top);
      next.resizeTo(screen.width, screen.height);
    }
    next.focus();
  } catch {}
}
function receive(value: unknown) {
  if (!state || !value || typeof value !== "object") return;
  const message = value as Record<string, unknown>;
  if (message.channel !== state.channel) return;
  lastReply = Date.now();
  if (message.type === "closed") {
    closeProjection();
    return;
  }
  if (message.type === "state")
    update({
      ...state,
      index: Math.max(0, Number(message.index) || 0),
      total: Math.max(0, Number(message.total) || 0),
      title: typeof message.title === "string" ? message.title : state.title,
      flash: message.flash === true,
      previewText: typeof message.previewText === "string" ? message.previewText.slice(0, 100000) : "",
      previewLayout: validLayout(message.previewLayout),
      ready: true,
      fullscreen: message.fullscreen === true,
      error: message.fullscreen === true ? "" : state.error,
    });
  if (message.type === "fullscreen-error")
    update({
      ...state,
      error: fullscreenFailureMessage(message.reason),
    });
}
export function listenForProjection() {
  const handler = (event: MessageEvent) => {
    if (event.origin === window.location.origin && event.data?.source === "songapp-projection") {
      if (state && event.data.channel === state.channel && event.source && "closed" in event.source)
        popup = event.source as Window;
      receive(event.data);
    }
  };
  window.addEventListener("message", handler);
  return () => window.removeEventListener("message", handler);
}

function validLayout(value: unknown): ProjectionLayout | undefined {
  if (!value || typeof value !== "object") return;
  const v = value as ProjectionLayout;
  if ([v.width, v.height, v.fontSize].every((n) => Number.isFinite(n) && n > 0 && n <= 20000))
    return { width: v.width, height: v.height, fontSize: v.fontSize };
}

function fullscreenFailureMessage(reason: unknown) {
  const messages: Record<string, string> = {
    permission:
      "Chrome a refuzat fullscreen automat pentru această adresă și acest profil. Verifică asistentul Configurare proiecție, apoi repornește complet Chrome. Instalarea conectorului FreeShow nu acordă această permisiune.",
    focus: "Fereastra proiectată nu este activă. Activeaz-o, apoi reîncearcă Ecran complet din comenzi.",
    screen:
      "Fullscreen nu a fost confirmat pe ecranul ales. Verifică permisiunea de administrare a ecranelor și că ecranul este conectat, apoi reia proiecția.",
    unsupported: "Acest browser nu oferă API-ul fullscreen. Folosește Chrome pe PC-ul de proiecție.",
  };
  return (
    messages[String(reason)] ||
    "Fullscreen nu a fost confirmat. Verifică permisiunea pentru adresa curentă și profilul Chrome, apoi reia testul din Configurare proiecție."
  );
}
