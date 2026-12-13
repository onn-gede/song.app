"use client";
import { useState } from "react";
import { formatDateTime } from "@/lib/format";
import type { RecentUsage } from "@/features/meetings/types";

export function getRecentUsageTooltip(usage?: RecentUsage) {
  if (!usage) return null;
  const count = usage.times_used > 1 ? ` · ${usage.times_used} folosiri` : "";
  const meeting = usage.last_meeting_title ? ` · ${usage.last_meeting_title}` : "";
  return `Folosită recent: ${formatDateTime(usage.last_used_at)}${meeting}${count}`;
}

export function RecentUsageIcon({
  usage,
  label = "Folosită recent",
}: {
  usage?: RecentUsage;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const tooltip = getRecentUsageTooltip(usage);
  if (!tooltip) return null;

  return (
    <span className="recent-usage-control">
      <button
        type="button"
        className="recent-usage-icon"
        title={tooltip}
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        !
      </button>
      {open ? (
        <span className="recent-usage-detail" role="status">
          {tooltip}
        </span>
      ) : null}
    </span>
  );
}
