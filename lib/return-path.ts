export function safeSongReturnPath(value?: string | null) {
  if (!value || value.length > 1500 || !value.startsWith("/") || value.startsWith("//")) return null;
  try {
    const url = new URL(value, "https://songapp.local");
    if (url.origin !== "https://songapp.local") return null;
    if (/^\/meetings\/[0-9a-f-]+$/i.test(url.pathname) && !url.search && !url.hash) return value;
    if (/^\/program\/[a-z0-9-]+$/i.test(url.pathname) && !url.search && !url.hash) return value;
    if (url.pathname === "/songs" && (!url.hash || /^#song-[0-9a-f-]+$/i.test(url.hash))) return value;
    return null;
  } catch {
    return null;
  }
}

export function songDetailHref(songId: string, returnTo?: string | null) {
  const safeReturn = safeSongReturnPath(returnTo);
  return `/songs/${songId}${safeReturn ? `?returnTo=${encodeURIComponent(safeReturn)}` : ""}`;
}
