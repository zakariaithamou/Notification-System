import { Temporal } from "@js-temporal/polyfill";
import { Globe2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const two = (value: number) => String(value).padStart(2, "0");
const field =
  "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900";
const chip =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:border-blue-500 aria-pressed:border-blue-800 aria-pressed:bg-blue-900 aria-pressed:text-white";

export function SchedulePicker({
  zone,
  initialIso,
}: {
  zone: string;
  initialIso?: string;
}) {
  const [initial] = useState(() =>
    initialIso
      ? Temporal.Instant.from(initialIso).toZonedDateTimeISO(zone)
      : Temporal.Now.zonedDateTimeISO(zone).add({ minutes: 30 }),
  );
  const today = Temporal.Now.plainDateISO(zone);
  const [date, setDate] = useState(initial.toPlainDate().toString());
  const [time, setTime] = useState(
    two(initial.hour) + ":" + two(initial.minute),
  );
  const clock = useRef<HTMLDialogElement>(null);
  const [dial, setDial] = useState<"hour" | "minute" | null>(null);
  useEffect(() => {
    if (dial && !clock.current?.open) clock.current?.showModal();
  }, [dial]);
  const [hour, minute] = (time || "00:00").split(":").map(Number);
  const pm = hour >= 12;
  const hours = dial === "hour";
  const angle = hours ? (hour % 12) * 30 : minute * 6;
  function select(i: number) {
    if (hours) {
      setTime(two(i + (pm ? 12 : 0)) + ":" + two(minute));
      setDial("minute");
    } else setTime(two(hour) + ":" + two(i * 5));
  }
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label className="block font-medium" htmlFor="schedule-date">
            Date
          </label>
          <input
            id="schedule-date"
            className={field}
            name="scheduleDate"
            type="date"
            onClick={(event) => {
              setDial(null);
              try {
                event.currentTarget.showPicker?.();
              } catch {
                // Leave the native calendar control available in restricted browsers.
              }
            }}
            required
            min={today.toString()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <label className="block font-medium" htmlFor="schedule-time">
            Time
          </label>
          <input
            id="schedule-time"
            className={field + " [&::-webkit-calendar-picker-indicator]:hidden"}
            type="time"
            name="scheduleTime"
            required
            value={time}
            onChange={(event) => setTime(event.target.value)}
            aria-haspopup="dialog"
            aria-controls="clock-panel"
            onClick={(event) => {
              event.preventDefault();
              setDial("hour");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setDial("hour");
              }
            }}
          />
          {dial && (
            <dialog
              id="clock-panel"
              ref={clock}
              aria-label="Choose delivery time"
              className="m-auto max-h-[90dvh] w-80 max-w-[92vw] overflow-y-auto rounded-xl bg-white p-0 text-slate-800 shadow-xl backdrop:bg-slate-950/35"
              onClose={(event) => {
                if (!event.currentTarget.open) setDial(null);
              }}
              onClick={(event) => {
                if (event.target === event.currentTarget)
                  clock.current?.close();
              }}
            >
              <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
                <div className="flex flex-wrap items-center justify-center gap-1 tabular-nums">
                  <button
                    type="button"
                    className={chip}
                    aria-label={"Hour " + (hour % 12 || 12)}
                    aria-pressed={hours}
                    onClick={() => setDial("hour")}
                  >
                    {two(hour % 12 || 12)}
                  </button>
                  :
                  <button
                    type="button"
                    className={chip}
                    aria-label={"Minute " + minute}
                    aria-pressed={!hours}
                    onClick={() => setDial("minute")}
                  >
                    {two(minute)}
                  </button>
                  {["AM", "PM"].map((label, i) => (
                    <button
                      type="button"
                      key={label}
                      className={chip}
                      aria-pressed={pm === Boolean(i)}
                      onClick={() =>
                        setTime(two((hour % 12) + i * 12) + ":" + two(minute))
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p
                  aria-live="polite"
                  className="mt-3 text-center text-xs text-slate-500"
                >
                  {hours ? "Choose an hour" : "Choose minutes"}
                </p>
                <div className="relative mx-auto my-3 aspect-square w-full max-w-64 rounded-full bg-blue-50">
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1/2 left-1/2 h-[39%] w-0.5 origin-bottom bg-blue-400"
                    style={{ transform: `rotate(${angle}deg)` }}
                  />
                  <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-900" />
                  {Array.from({ length: 12 }, (_, i) => {
                    const rad = (i * Math.PI) / 6;
                    const label = hours ? String(i || 12) : two(i * 5);
                    return (
                      <button
                        type="button"
                        key={i}
                        aria-label={label + (hours ? " hours" : " minutes")}
                        aria-pressed={angle === i * 30}
                        className="absolute flex aspect-square w-[17%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-medium hover:bg-blue-200 aria-pressed:bg-blue-900 aria-pressed:text-white"
                        style={{
                          left: 50 + 39 * Math.sin(rad) + "%",
                          top: 50 - 39 * Math.cos(rad) + "%",
                        }}
                        onClick={() => select(i)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="w-full rounded-lg bg-blue-900 py-2 font-medium text-white hover:bg-blue-800"
                  onClick={() => clock.current?.close()}
                >
                  Done
                </button>
              </div>
            </dialog>
          )}
        </div>
      </div>
      <p className="flex items-center gap-2 text-xs text-slate-600">
        <Globe2 size={15} />
        Device time zone: {zone}
      </p>
    </div>
  );
}
