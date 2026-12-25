import { Temporal } from "@js-temporal/polyfill";
import { CalendarClock, Send } from "lucide-react";

import { useState } from "react";
import { SchedulePicker } from "./SchedulePicker";

export function scheduledInstant(
  date: string,
  time: string,
  zone = Temporal.Now.timeZoneId(),
) {
  let instant: Temporal.Instant;
  try {
    instant = Temporal.PlainDateTime.from(`${date}T${time}`)
      .toZonedDateTime(zone, { disambiguation: "reject" })
      .toInstant();
  } catch {
    throw new Error(`Choose a valid, unambiguous time in ${zone}.`);
  }
  if (Temporal.Instant.compare(instant, Temporal.Now.instant()) <= 0) {
    throw new Error("Choose a delivery time in the future.");
  }
  return instant.toString();
}

interface Props {
  later: boolean;
  onChange: (later: boolean) => void;
  disabled: boolean;
}

export function DeliveryTime({ later, onChange, disabled }: Props) {
  const [zone] = useState(() => Temporal.Now.timeZoneId());
  return (
    <fieldset disabled={disabled} className="space-y-3 text-sm text-slate-800">
      <legend className="mb-2 font-semibold">Delivery time</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { value: false, title: "Send now", Icon: Send },
          { value: true, title: "Schedule later", Icon: CalendarClock },
        ].map(({ value, title, Icon }) => (
          <label
            key={title}
            className={
              "flex cursor-pointer items-center gap-3 rounded-lg border p-3 font-medium focus-within:ring-2 focus-within:ring-blue-400 " +
              (later === value
                ? "border-blue-700 bg-blue-50 text-blue-900"
                : "border-slate-200 hover:bg-slate-50")
            }
          >
            <Icon size={18} />
            {title}
            <input
              type="radio"
              className="ml-auto accent-blue-900"
              name="deliveryTime"
              value={value ? "later" : "now"}
              checked={later === value}
              onChange={() => onChange(value)}
            />
          </label>
        ))}
      </div>
      <input type="hidden" name="scheduleZone" value={zone} />
      {later && <SchedulePicker zone={zone} />}
    </fieldset>
  );
}
