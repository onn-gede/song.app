export type NotebookCollection = { id?: string; name?: string | null; short_code?: string | null };
export function isChoirCollection(collection?: NotebookCollection | null) {
  const name = String(collection?.name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  return collection?.short_code?.toUpperCase() === "COR" || name === "cor" || name.startsWith("cor ");
}
export function notebookNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 9999)
    throw new Error("Numărul caietului trebuie să fie între 1 și 9999.");
  return n;
}
