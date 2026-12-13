"use client";

/** Fullscreen is an explicit API call; window.open's obsolete fullscreen flag is ignored by Chrome. */
export async function requestProjectionFullscreen() {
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
