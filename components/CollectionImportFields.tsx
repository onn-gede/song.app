"use client";
import { useId, useState } from "react";
import { isChoirCollection, type NotebookCollection } from "@/lib/notebooks";
export function NotebookField({
  collection,
  value,
  onChange,
  options = [],
  required = true,
}: {
  collection?: NotebookCollection | null;
  value?: string;
  onChange?: (value: string) => void;
  options?: number[];
  required?: boolean;
}) {
  const id = useId();
  if (!isChoirCollection(collection)) return null;
  return (
    <label className="label">
      Caiet · {collection?.name || "Cor"}
      <input
        className="input"
        type="number"
        min="1"
        max="9999"
        step="1"
        name="notebook_number"
        list={id}
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        required={required}
        placeholder="ex: 1"
      />
      <datalist id={id}>
        {options.map((n) => (
          <option key={n} value={n}>
            Caiet {n}
          </option>
        ))}
      </datalist>
      <small>
        Alege un caiet existent sau introdu numărul unui caiet nou. Numărul cântării este separat.
      </small>
    </label>
  );
}
export function CollectionImportFields({
  collections,
  notebooks = {},
  initialNumber = "",
  showNumber = true,
  allowNew = true,
}: {
  collections: Array<NotebookCollection & { id: string; name: string }>;
  notebooks?: Record<string, number[]>;
  initialNumber?: string;
  showNumber?: boolean;
  allowNew?: boolean;
}) {
  const [selected, setSelected] = useState(""),
    [name, setName] = useState("");
  const collection = collections.find((c) => c.id === selected) || { name };
  return (
    <div className="form-grid">
      <div className="form-two">
        <label className="label">
          Colecție existentă
          <select
            className="select"
            name="collection_id"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Alege colecția...</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {allowNew ? (
          <label className="label">
            Sau colecție nouă
            <input
              className="input"
              name="new_collection_name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex: Colinde 2026"
            />
          </label>
        ) : null}
      </div>
      <div className="form-two">
        {showNumber ? (
          <label className="label">
            Număr în colecție
            <input
              className="input"
              name="song_number"
              defaultValue={initialNumber}
              maxLength={60}
              placeholder={
                isChoirCollection(collection) ? "Automat în caietul ales" : "Automat sau completează manual"
              }
            />
          </label>
        ) : null}
        <NotebookField key={selected || name} collection={collection} options={notebooks[selected] || []} />
      </div>
    </div>
  );
}
