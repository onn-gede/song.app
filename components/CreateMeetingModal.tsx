"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
const Dialog = dynamic(() => import("./CreateMeetingDialog").then((m) => m.CreateMeetingDialog), {
  ssr: false,
  loading: () => <p role="status">Se deschide formularul…</p>,
});
export function CreateMeetingModal() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) wasOpen.current = true;
    else if (wasOpen.current) {
      wasOpen.current = false;
      trigger.current?.focus({ preventScroll: true });
    }
  }, [open]);
  return (
    <>
      <button ref={trigger} className="btn" type="button" onClick={() => setOpen(true)}>
        + Creează program nou
      </button>
      {open ? (
        <Dialog
          onClose={() => {
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
