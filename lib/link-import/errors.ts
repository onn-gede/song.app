/** Expected source/validation failures can be returned without React hiding their message. */
export class LinkImportError extends Error {}
export type LinkActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
const accessMessages = new Set([
  "Trebuie să te autentifici.",
  "Contul nu are acces activ.",
  "Nu ai permisiunea pentru această operațiune.",
]);
export function linkActionError(error: unknown, fallback: string) {
  return error instanceof LinkImportError || (error instanceof Error && accessMessages.has(error.message))
    ? error.message
    : fallback;
}
