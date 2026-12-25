"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export default function LocalTime({ iso }: { iso: string }) {
  const zone = useSyncExternalStore(
    subscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );
  return (
    <time className="block" dateTime={iso}>
      {new Date(iso).toLocaleString(undefined, {
        timeZone: zone,
        dateStyle: "medium",
        timeStyle: "short",
      })}
      <span className="block text-xs font-normal text-slate-500">{zone}</span>
    </time>
  );
}
