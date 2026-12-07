"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { PresentationLaunchButton } from "./PresentationLaunchButton";

export function ProjectionShortcuts() {
  const pathname = usePathname();
  const query = useSearchParams();
  const [selected, setSelected] = useState("");
  useEffect(() => {
    setSelected("");
    const select = (event: Event) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>("[data-song-presentation]");
      if (card?.dataset.songPresentation) {
        document
          .querySelectorAll("[data-projection-selected]")
          .forEach((el) => el.removeAttribute("data-projection-selected"));
        card.setAttribute("data-projection-selected", "true");
        setSelected(card.dataset.songPresentation);
      }
    };
    document.addEventListener("pointerdown", select);
    document.addEventListener("focusin", select);
    return () => {
      document.removeEventListener("pointerdown", select);
      document.removeEventListener("focusin", select);
    };
  }, [pathname]);
  const song = pathname.match(/^\/songs\/([0-9a-f-]{36})(?:\/(?:lyrics|edit))?$/i);
  const href = pathname.endsWith("/present")
    ? `${pathname}?${query}`
    : song
      ? `/songs/${song[1]}/present?returnTo=${encodeURIComponent(pathname)}`
      : selected;
  return href && query.get("projection") !== "1" ? (
    <PresentationLaunchButton href={href} shortcutOnly />
  ) : null;
}
