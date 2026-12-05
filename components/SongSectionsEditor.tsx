"use client";
import { useState } from "react";
import { ImportSectionEditor } from "./ImportSectionEditor";
import { stripRepeatedSongTitleLines } from "@/lib/songTextCleanup";
import type { StructuredSongSection } from "@/lib/section-editor";
type SectionInput = {
  id?: string;
  section_type?: string;
  section_label?: string | null;
  content?: string | null;
};
export function SongSectionsEditor({
  sections,
  songTitle,
}: {
  sections: SectionInput[];
  songTitle?: string;
}) {
  const [items, setItems] = useState<StructuredSongSection[]>(() =>
    (sections.length ? sections : [{}]).map((section, index) => ({
      section_type: section.section_type || "verse",
      section_label: section.section_label || "",
      position: index + 1,
      content: stripRepeatedSongTitleLines(section.content || "", songTitle),
    })),
  );
  return (
    <div className="section-editor">
      <input type="hidden" name="sections_count" value={items.length} />
      {items.map((item, index) => (
        <span key={index}>
          <input type="hidden" name={`section_type_${index}`} value={item.section_type} />
          <input type="hidden" name={`section_label_${index}`} value={item.section_label} />
          <input type="hidden" name={`section_content_${index}`} value={item.content} />
        </span>
      ))}
      <ImportSectionEditor initial={items} onChange={setItems} />
    </div>
  );
}
