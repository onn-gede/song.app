"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addProgramSong } from "@/lib/program-add";
import Link from "next/link";
import { MeetingDatePicker } from "./MeetingDatePicker";
import { Icon } from "./Icon";
import { MeetingStatusBadge } from "./MeetingStatus";
import { formatDateTime } from "@/lib/format";
import { currentTimeMs } from "@/lib/clock";
import {
  addSongToMeetingAction,
  createMeetingAndAddSongAction,
  listMeetingsAction,
} from "@/features/meetings/server/actions";
import type { MeetingOption } from "@/features/meetings/types";

export function AddSongToMeeting({
  songId,
  songTitle,
  defaultKey = "",
  compact = false,
  sourceOptions = [],
  existingMeetingIds = [],
}: {
  songId: string;
  songTitle: string;
  defaultKey?: string | null;
  compact?: boolean;
  sourceOptions?: { id: string; name: string; number: string | null; color?: string | null }[];
  existingMeetingIds?: string[];
}) {
  const receipt = useRef<{ key: string; id: string } | null>(null);
  const requestId = useRef("");
  const addLock = useRef(false);
  const [sourceId, setSourceId] = useState(sourceOptions[0]?.id || "");
  const creationLock = useRef(false);
  const [open, setOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState(defaultKey || "");
  const [meetings, setMeetings] = useState<MeetingOption[]>([]);
  const [createdMeetingId, setCreatedMeetingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function loadMeetings() {
    try {
      const data = await listMeetingsAction();
      setMeetings(data);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Nu am putut încărca programele.");
    }
  }

  useEffect(() => {
    if (open) void loadMeetings();
  }, [open]);

  function addToMeeting(meetingId: string, isBackup: boolean) {
    if (addLock.current) return;
    addLock.current = true;
    const key = [meetingId, songId, sourceId, isBackup, selectedKey.trim()].join(":");
    if (receipt.current?.key !== key) receipt.current = { key, id: crypto.randomUUID() };
    setError(null);
    setMessage(null);
    setCreatedMeetingId(null);
    startTransition(async () => {
      try {
        await addProgramSong({
          meetingId,
          songId,
          isBackup,
          sourceId: sourceId || null,
          selectedKey: selectedKey.trim() || null,
          requestId: receipt.current!.id,
        });
        receipt.current = null;
        setCreatedMeetingId(meetingId);
        setMessage(isBackup ? "Cântarea a fost adăugată ca backup." : "Cântarea a fost adăugată în program.");
        /* confirmed item already returned */
      } catch (error) {
        setError(error instanceof Error ? error.message : "Nu am putut adăuga cântarea.");
      } finally {
        addLock.current = false;
      }
    });
  }

  function createMeetingAndAdd(formData: FormData) {
    if (creationLock.current) return;
    creationLock.current = true;
    setError(null);
    setMessage(null);
    setCreatedMeetingId(null);
    startTransition(async () => {
      try {
        const title = String(formData.get("title") || "").trim();
        const meetingType = String(formData.get("meeting_type") || "").trim();
        const meetingDate = String(formData.get("meeting_date") || "");
        const isBackup = formData.get("is_backup") === "on";
        const programKind = formData.get("program_kind") === "rehearsal" ? "rehearsal" : "official";

        const meetingId = await createMeetingAndAddSongAction({
          title,
          meetingType: meetingType || null,
          meetingDate,
          songId,
          sourceId: sourceId || null,
          isBackup,
          requestId: requestId.current,
          programKind,
          selectedKey: selectedKey.trim() || null,
        });

        receipt.current = null;
        setCreatedMeetingId(meetingId);
        setMessage("Programul a fost creat și cântarea a fost adăugată.");
        window.dispatchEvent(new Event("songapp:force-loader"));
        await loadMeetings();
      } catch (error) {
        creationLock.current = false;
        setError(error instanceof Error ? error.message : "Nu am putut crea programul.");
      }
    });
  }

  return (
    <>
      <button
        className={compact ? "song-add-button" : "btn secondary btn-compact"}
        type="button"
        aria-label={`Adaugă ${songTitle} în program`}
        onClick={() => {
          requestId.current = crypto.randomUUID();
          creationLock.current = false;
          setSelectedKey(defaultKey || "");
          setMessage(null);
          setError(null);
          setCreatedMeetingId(null);
          setOpen(true);
        }}
      >
        {compact ? <Icon name="plus" size={18} /> : "Adaugă în program"}
      </button>

      {open ? (
        <div className="dialog-backdrop" role="presentation">
          <div
            className="dialog dialog-wide"
            role="dialog"
            aria-modal="true"
            aria-label="Adaugă cântare în program"
          >
            {sourceOptions.length ? (
              <fieldset className="source-radio-list">
                <legend>Alege colecția pentru program</legend>
                {sourceOptions.map((source) => (
                  <label key={source.id} style={{ borderLeft: `4px solid ${source.color || "#64748b"}` }}>
                    <input
                      type="radio"
                      name="source-choice"
                      checked={sourceId === source.id}
                      onChange={() => setSourceId(source.id)}
                    />
                    <span>
                      {source.name} · nr. {source.number || "—"}
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : null}
            <div className="top-row">
              <div>
                <div className="eyebrow">Adaugă cântare</div>
                <h2>{songTitle}</h2>
              </div>
              <button className="btn secondary" type="button" onClick={() => setOpen(false)}>
                Închide
              </button>
            </div>
            <label className="label add-song-key">
              Tonalitate pentru această apariție
              <input
                className="input"
                value={selectedKey}
                onChange={(event) => setSelectedKey(event.target.value)}
                maxLength={20}
                inputMode="text"
                placeholder="Ex.: G, Em, F#"
              />
              <small>
                Este salvată în program. Dacă piesa nu are încă tonalitate implicită, aceasta devine și
                tonalitatea cântării.
              </small>
            </label>

            {message ? (
              <p className="success">
                {message}{" "}
                {createdMeetingId ? (
                  <Link href={`/meetings/${createdMeetingId}`}>Deschide programul</Link>
                ) : null}
              </p>
            ) : null}
            {error ? <p className="error">{error}</p> : null}

            <div className="grid grid-2">
              <section className="card-soft">
                <h3>Program existent</h3>
                <div className="list compact-list">
                  {meetings.length === 0 ? (
                    <p className="muted">Nu există programe active sau viitoare.</p>
                  ) : null}
                  {meetings.map((meeting) => (
                    <div className="row compact-row" key={meeting.id}>
                      <div className="row-main">
                        <div className="row-title">
                          {meeting.title}
                          {existingMeetingIds.includes(meeting.id) ? (
                            <span className="badge scheduled-program-badge">Deja adăugată</span>
                          ) : null}
                        </div>
                        <div className="muted small">
                          {formatDateTime(meeting.meeting_date)}{" "}
                          <MeetingStatusBadge
                            date={meeting.meeting_date}
                            status={meeting.status}
                            template={meeting.is_template}
                            initialNow={currentTimeMs()}
                          />
                        </div>
                      </div>
                      <div className="inline-form nowrap">
                        <button
                          className="btn btn-compact"
                          type="button"
                          disabled={isPending}
                          onClick={() => addToMeeting(meeting.id, false)}
                        >
                          Normal
                        </button>
                        <button
                          className="btn secondary btn-compact"
                          type="button"
                          disabled={isPending}
                          onClick={() => addToMeeting(meeting.id, true)}
                        >
                          Backup
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card-soft">
                <h3>Program nou</h3>
                <form action={createMeetingAndAdd} className="form-grid">
                  <label className="label">
                    Titlu
                    <input className="input" name="title" placeholder="Duminică dimineața" required />
                  </label>
                  <label className="label">
                    Tip întâlnire
                    <input className="input" name="meeting_type" placeholder="duminica_dimineata" />
                  </label>
                  <fieldset className="program-kind-picker compact">
                    <legend>Tip program</legend>
                    <label>
                      <input type="radio" name="program_kind" value="official" defaultChecked />
                      <span>
                        <strong>Oficial</strong>
                        <small>Se numără în istoric</small>
                      </span>
                    </label>
                    <label>
                      <input type="radio" name="program_kind" value="rehearsal" />
                      <span>
                        <strong>Repetiție</strong>
                        <small>Nu se numără în istoric</small>
                      </span>
                    </label>
                  </fieldset>
                  <MeetingDatePicker disabled={isPending} />
                  <label className="inline-form small">
                    <input name="is_backup" type="checkbox" /> Adaugă direct ca backup
                  </label>
                  <button className="btn" type="submit" disabled={isPending}>
                    Creează și adaugă
                  </button>
                </form>
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
