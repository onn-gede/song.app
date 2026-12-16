import type { CollectionSource } from "@/lib/collection-colors";
export function SourceTags({ source }: { source: CollectionSource | null }) {
  return source ? (
    <>
      {source.notebook_number ? (
        <span className="badge song-source-notebook">Caiet {source.notebook_number}</span>
      ) : null}
      <span className="badge song-source-number">Nr. {source.number || "—"}</span>
      <span className="badge song-source-collection">{source.name}</span>
    </>
  ) : (
    <span className="badge song-source-collection is-unassigned">Fără colecție</span>
  );
}
