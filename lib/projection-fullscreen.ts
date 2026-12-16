"use client";

/** Fullscreen is an explicit API call; window.open's obsolete fullscreen flag is ignored by Chrome. */
async function enterFullscreen() {
  if (document.fullscreenElement) return;
  if (!document.documentElement.requestFullscreen) throw new Error("Fullscreen API indisponibil.");
  const query = new URLSearchParams(location.search);
  const left = query.get("screenLeft"),
    top = query.get("screenTop");
  const getDetails = (
    window as Window & {
      getScreenDetails?: () => Promise<{ screens: Array<Screen & { left: number; top: number }> }>;
    }
  ).getScreenDetails;
  let target: Screen | undefined;
  if (left !== null && top !== null && getDetails) {
    const details = await getDetails.call(window);
    target = details.screens.find((screen) => screen.left === Number(left) && screen.top === Number(top));
    if (!target) throw new Error("Ecranul selectat nu mai este conectat.");
  }
  await document.documentElement.requestFullscreen({
    navigationUI: "hide",
    ...(target ? { screen: target } : {}),
  } as FullscreenOptions);
  if (!document.fullscreenElement) throw new Error("Browserul nu a confirmat fullscreen.");
}

export async function automaticFullscreenPermission() {
  try {
    return (
      await navigator.permissions.query({
        name: "fullscreen",
        allowWithoutGesture: true,
      } as unknown as PermissionDescriptor)
    ).state;
  } catch {
    return "unknown";
  }
}
export async function requestProjectionFullscreen() {
  try {
    await enterFullscreen();
  } catch (error) {
    // Retry once only with an existing grant: a newly opened window may still be gaining focus.
    if ((await automaticFullscreenPermission()) !== "granted") throw error;
    window.focus();
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (!document.fullscreenElement) await enterFullscreen();
  }
}
export async function projectionFullscreenFailure() {
  const query = new URLSearchParams(location.search);
  const permission = await automaticFullscreenPermission();
  if (!document.documentElement.requestFullscreen) return "unsupported";
  if (permission === "denied" || permission === "prompt") return "permission";
  if (document.visibilityState === "hidden" || !document.hasFocus()) return "focus";
  if (query.has("screenLeft")) return "screen";
  return "unknown";
}
