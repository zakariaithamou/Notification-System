import mongoose, { type Types } from "mongoose";
import Department from "@/db/models/Department";
import Notification from "@/db/models/Notification";
import dbConnect from "@/lib/dbConnect";
import { pageSize } from "@/lib/notificationHistory";
import {
  range,
  zone,
  summarize,
  type Row,
  type Filter,
  type State,
} from "@/lib/adminReport";

function match(f: Filter, from: Date) {
  return {
    createdAt: { $gte: from, $lte: new Date() },
    ...(f.departmentId !== "all" && {
      departmentId: new mongoose.Types.ObjectId(f.departmentId),
    }),
    ...(f.channel !== "all" && { channel: f.channel }),
    ...(f.status !== "all" && { status: f.status }),
  };
}
type MetricRow = Row & { _id: { departmentId?: Types.ObjectId } };
async function metricRows(f: Filter, byDepartment = false) {
  await dbConnect();
  const { dates, from } = range(f.days);
  const sent = { $ne: [{ $ifNull: ["$sentAt", null] }, null] };
  const delivered = {
    $or: [
      { $in: ["$status", ["delivered", "opened"]] },
      {
        $anyElementTrue: [
          {
            $map: {
              input: { $ifNull: ["$providerId", []] },
              as: "provider",
              in: { $ifNull: ["$$provider.deliveredAt", false] },
            },
          },
        ],
      },
    ],
  };
  const rows = await Notification.aggregate<MetricRow>([
    { $match: match(f, from) },
    {
      $group: {
        _id: {
          date: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: zone,
            },
          },
          status: "$status",
          ...(byDepartment && { departmentId: "$departmentId" }),
        },
        count: { $sum: 1 },
        sent: { $sum: { $cond: [sent, 1, 0] } },
        delivered: { $sum: { $cond: [{ $and: [sent, delivered] }, 1, 0] } },
      },
    },
  ]);
  return { rows, dates };
}
export async function metrics(f: Filter) {
  const { rows, dates } = await metricRows(f);
  return summarize(rows, dates);
}
export async function departmentMetrics(
  f: Filter,
  list: { id: string; name: string }[],
) {
  // The department picker narrows the comparison cards, never the university total.
  const { rows, dates } = await metricRows({ ...f, departmentId: "all" }, true);
  const grouped = new Map<string, Row[]>();
  for (const row of rows) {
    const id = String(row._id.departmentId);
    const bucket = grouped.get(id) ?? [];
    bucket.push(row);
    grouped.set(id, bucket);
  }
  const departments = list
    .filter(
      (d) => f.departmentId === "all" || d.id === f.departmentId.toLowerCase(),
    )
    .map((d) => ({ ...d, report: summarize(grouped.get(d.id) ?? [], dates) }));
  return { total: summarize(rows, dates), departments };
}
export async function directory() {
  await dbConnect();
  const list = await Department.find().select("name").sort({ name: 1 }).lean();
  return list.map((d) => ({ id: String(d._id), name: d.name }));
}
export async function history(f: Filter) {
  await dbConnect();
  const filter = match(f, range(f.days).from);
  const [items, total] = await Promise.all([
    Notification.aggregate<{
      _id: Types.ObjectId;
      departmentId: Types.ObjectId;
      channel: string;
      status: State;
      createdAt: Date;
      scheduledAt?: Date;
      count: number;
    }>([
      { $match: filter },
      { $sort: { createdAt: -1, _id: -1 } },
      { $skip: (f.page - 1) * pageSize },
      { $limit: pageSize },
      {
        $project: {
          departmentId: 1,
          channel: 1,
          status: 1,
          createdAt: 1,
          scheduledAt: 1,
          count: { $size: { $ifNull: ["$recipients", []] } },
        },
      },
    ]),
    Notification.countDocuments(filter),
  ]);
  return { items, total };
}
export async function overview(f: Filter) {
  await dbConnect();
  const filter = match(f, range(f.days).from);
  const [report, active, top, failures] = await Promise.all([
    metrics(f),
    Department.countDocuments({ active: true }),
    Notification.aggregate<{
      _id: Types.ObjectId;
      count: number;
      name: string;
    }>([
      { $match: filter },
      { $group: { _id: "$departmentId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: Department.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "dept",
        },
      },
      { $project: { count: 1, name: { $first: "$dept.name" } } },
    ]),
    Notification.find({ ...filter, status: "failed" })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("departmentId createdAt channel")
      .populate<{ departmentId: { name: string } | null }>(
        "departmentId",
        "name",
      )
      .lean(),
  ]);
  return { report, active, top, failures };
}
