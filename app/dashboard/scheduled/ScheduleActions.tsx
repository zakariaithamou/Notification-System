"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CalendarClock } from "lucide-react";
import { SchedulePicker } from "../notifications/SchedulePicker";
import { scheduledInstant } from "../notifications/DeliveryTime";
import { changeSchedule } from "./actions";

export default function ScheduleActions({
  id,
  iso,
  subject,
}: {
  id: string;
  iso: string;
  subject: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState<"cancel" | "reschedule" | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const cancel = action === "cancel";
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  // Mount the form before the modal takes focus and blocks the rest of the page.
  useEffect(() => {
    if (action && !dialog.current?.open) dialog.current?.showModal();
  }, [action]);

  function open(value: "cancel" | "reschedule") {
    setError("");
    setAction(value);
  }
  function dismiss() {
    dialog.current?.close();
    setAction(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!action || saving) return;
    const form = new FormData(e.currentTarget);
    let next: string | undefined;
    if (!cancel) {
      try {
        next = scheduledInstant(
          String(form.get("scheduleDate")),
          String(form.get("scheduleTime")),
          zone,
        );
        if (Date.parse(next) === Date.parse(iso)) {
          setError("Choose a different time.");
          return;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Choose a valid time.");
        return;
      }
    }
    setSaving(true);
    setError("");
    try {
      const problem = await changeSchedule(id, iso, action, next);
      if (problem) setError(problem);
      else dismiss();
    } catch {
      setError("Could not confirm the change. Refresh to check the schedule.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="flex flex-wrap gap-2 text-sm lg:justify-end">
      <button
        type="button"
        className="flex items-center gap-1 rounded-lg border border-blue-200 px-2 py-2 font-medium text-blue-900 hover:bg-blue-50"
        onClick={() => open("reschedule")}
      >
        <CalendarClock size={15} />
        Reschedule
      </button>
      <button
        type="button"
        className="flex items-center gap-1 rounded-lg border border-red-200 px-2 py-2 font-medium text-red-700 hover:bg-red-50"
        onClick={() => open("cancel")}
      >
        Cancel
      </button>
      {action &&
        createPortal(
          <dialog
            ref={dialog}
            onClick={(e) => {
              if (!saving && e.target === e.currentTarget) {
                const rect = e.currentTarget.getBoundingClientRect();
                if (
                  e.clientX < rect.left ||
                  e.clientX > rect.right ||
                  e.clientY < rect.top ||
                  e.clientY > rect.bottom
                )
                  dismiss();
              }
            }}
            aria-labelledby={"title-" + id}
            onCancel={(e) => {
              if (saving) e.preventDefault();
            }}
            onClose={(event) => {
              if (
                event.target === event.currentTarget &&
                !event.currentTarget.open
              )
                setAction(null);
            }}
            className="m-auto max-h-[90dvh] w-[min(92vw,34rem)] rounded-2xl p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/40"
          >
            <form className="space-y-4" onSubmit={submit}>
              <h2 id={"title-" + id} className="text-lg font-semibold">
                {cancel ? "Cancel notification?" : "Reschedule notification"}
              </h2>
              <p className="break-words font-medium">{subject}</p>
              {cancel ? (
                <p>
                  This notification will stay in History and will no longer be
                  sent.
                </p>
              ) : (
                <SchedulePicker zone={zone} initialIso={iso} />
              )}
              {error && (
                <p role="alert" className="text-red-700">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-3 py-2"
                  onClick={dismiss}
                >
                  {cancel ? "Keep scheduled" : "Back"}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={
                    "rounded-lg px-3 py-2 font-medium text-white disabled:opacity-50 " +
                    (cancel
                      ? "bg-red-700 hover:bg-red-800"
                      : "bg-blue-900 hover:bg-blue-800")
                  }
                >
                  {saving
                    ? "Saving..."
                    : cancel
                      ? "Cancel notification"
                      : "Save schedule"}
                </button>
              </div>
            </form>
          </dialog>,
          document.body,
        )}
    </div>
  );
}
