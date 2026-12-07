// Bounded instance cache also coalesces simultaneous identical requests. The
// database enforces the user budget across instances and keeps the durable cache.
const entries = new Map<string, { expires: number; value: Promise<unknown> }>();
export async function cachedYouTubeSearch<T>(key: string, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const current = entries.get(key);
  if (current && current.expires > now) return current.value as Promise<T>;
  for (const [k, v] of entries) if (v.expires <= now) entries.delete(k);
  if (entries.size >= 200) entries.delete(entries.keys().next().value!);
  const value = load();
  const entry = { expires: now + 6 * 3600000, value };
  entries.set(key, entry);
  try {
    const result = await value;
    if (result && typeof result === "object" && "warning" in result) entries.delete(key);
    return result;
  } catch (error) {
    if (entries.get(key) === entry) entries.delete(key);
    throw error;
  }
}
