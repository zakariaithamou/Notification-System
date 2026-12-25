import { z } from "zod";
import { statuses, channels, periods } from "./notificationHistory";
import { Temporal } from "@js-temporal/polyfill";
export const states = statuses;
export type State = keyof typeof states;
export const zone = "Africa/Casablanca";
export const query = z.object({
  days: z.coerce
    .number()
    .int()
    .refine((n) => periods.includes(n))
    .default(7),
  channel: z
    .enum([
      ...(Object.keys(channels) as (keyof typeof channels)[]),
      "all",
    ] as const)
    .default("all"),
  departmentId: z
    .union([z.literal("all"), z.string().regex(/^[a-f\d]{24}$/i)])
    .default("all"),
  status: z
    .enum([...(Object.keys(states) as State[]), "all"] as const)
    .default("all"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
export type Filter = z.infer<typeof query>;
export function range(days: number, now = Temporal.Now.zonedDateTimeISO(zone)) {
  const start = now.startOfDay().subtract({ days: days - 1 });
  return {
    from: new Date(start.epochMilliseconds),
    dates: Array.from({ length: days }, (_, i) =>
      start.add({ days: i }).toPlainDate().toString(),
    ),
  };
}
export function rate(delivered: number, sent: number) {
  return sent ? Number(((100 * delivered) / sent).toFixed(2)) : 0;
}
export type Row = {
  _id: { date: string; status: State };
  count: number;
  sent: number;
  delivered: number;
};
export function summarize(rows: Row[], dates: string[]) {
  const empty = () =>
    Object.fromEntries(Object.keys(states).map((k) => [k, 0])) as Record<
      State,
      number
    >;
  const totals = empty();
  const days = new Map(dates.map((date) => [date, { date, ...empty() }]));
  let total = 0,
    totalSent = 0,
    delivered = 0;
  for (const row of rows) {
    const { status, date } = row._id;
    const day = days.get(date);
    if (!day || !Object.hasOwn(totals, status)) continue;
    day[status] += row.count;
    totals[status] += row.count;
    total += row.count;
    totalSent += row.sent;
    delivered += row.delivered;
  }
  return {
    summary: {
      total,
      totalSent,
      deliverabilityRate: rate(delivered, totalSent),
    },
    timeline: [...days.values()],
    totals,
  };
}
