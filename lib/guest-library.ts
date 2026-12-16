export type GuestSource = {
  collection_id: string;
  collection: string;
  number: string | null;
  notebook_number?: number | null;
};
export type GuestSong = { id: string; title: string; sources: GuestSource[] };
export type GuestLibraryPage = {
  total: number;
  page: number;
  page_size: number;
  collections: { id: string; name: string }[];
  songs: GuestSong[];
};
export const isUUID = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export function safeGuestReturn(value?: string) {
  try {
    const url = new URL(value || "/biblioteca", "https://songapp.local");
    return url.origin === "https://songapp.local" && url.pathname === "/biblioteca" && url.href.length < 1800
      ? `${url.pathname}${url.search}`
      : "/biblioteca";
  } catch {
    return "/biblioteca";
  }
}
