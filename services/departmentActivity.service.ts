import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import Activity, { actions, type Action } from "@/db/models/DepartmentActivity";
import dbConnect from "@/lib/dbConnect";
import { zone, query } from "@/lib/adminReport";
import { pageSize } from "@/lib/notificationHistory";

export async function recordActivity(
  departmentId: string,
  action: Action,
  success = true,
) {
  // Authentication must still work if event storage is unavailable.
  try {
    await dbConnect();
    await Activity.create({ departmentId, action, success });
  } catch {
    console.error("Department activity write failed", action);
  }
}
const date = z.union([z.literal(""), z.iso.date()]).default("");
export const activityQuery = query
  .pick({ page: true, departmentId: true })
  .extend({
    action: z
      .enum([...(Object.keys(actions) as Action[]), "all"] as const)
      .default("all"),
    outcome: z.enum(["all", "success", "failed"]).default("all"),
    from: date,
    to: date,
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to);

function midnight(value: string, next = false) {
  return new Date(
    Temporal.PlainDate.from(value)
      .add({ days: next ? 1 : 0 })
      .toZonedDateTime(zone).epochMilliseconds,
  );
}
export function activityFilter(f: z.infer<typeof activityQuery>) {
  return {
    ...(f.departmentId !== "all" && { departmentId: f.departmentId }),
    ...(f.action !== "all" && { action: f.action }),
    ...(f.outcome !== "all" && { success: f.outcome === "success" }),
    ...((f.from || f.to) && {
      at: {
        ...(f.from && { $gte: midnight(f.from) }),
        ...(f.to && { $lt: midnight(f.to, true) }),
      },
    }),
  };
}
export async function activityReport(f: z.infer<typeof activityQuery>) {
  await dbConnect();
  const filter = activityFilter(f);
  const today = new Date(
    Temporal.Now.zonedDateTimeISO(zone).startOfDay().epochMilliseconds,
  );
  const [items, total, counts] = await Promise.all([
    Activity.find(filter)
      .sort({ at: -1, _id: -1 })
      .skip((f.page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Activity.countDocuments(filter),
    Activity.aggregate<{
      _id: { action: Action; success: boolean };
      count: number;
    }>([
      { $match: { at: { $gte: today } } },
      {
        $group: {
          _id: { action: "$action", success: "$success" },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);
  function count(action: Action, success = true) {
    return (
      counts.find((c) => c._id.action === action && c._id.success === success)
        ?.count ?? 0
    );
  }
  return {
    items,
    total,
    signIns: count("login"),
    signOuts: count("logout"),
    failed: count("login", false),
    otp: count("otp", false),
  };
}
