import { Types } from "mongoose";
import Notification, { type INotification } from "@/db/models/Notification";
import Department from "@/db/models/Department";
import Template from "@/db/models/Template";

export const getOverviewDepartment = (id: string) =>
  Department.findById(id)
    .select("name contactEmail active allowedChannels")
    .lean()
    .exec();

export const countDepartmentTemplates = (departmentId: string) =>
  Template.countDocuments({ departmentId }).exec();

interface Totals {
  total: number;
  failed: number;
  sent: number;
  delivered: number;
}

export async function getWeeklySummary(id: string) {
  // Match History's rolling seven-day filter and Metrics' delivery definition.
  const sent = { $ne: [{ $ifNull: ["$sentAt", null] }, null] };
  const delivered = {
    $or: [
      { $in: ["$status", ["delivered", "opened"]] },
      {
        $anyElementTrue: [
          {
            $map: {
              input: { $ifNull: ["$providerId", []] },
              as: "record",
              in: { $toBool: "$$record.deliveredAt" },
            },
          },
        ],
      },
    ],
  };
  const [counts] = await Notification.aggregate<Totals>([
    {
      $match: {
        departmentId: new Types.ObjectId(id),
        createdAt: { $gte: new Date(Date.now() - 7 * 86400000) },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
        sent: { $sum: { $cond: [sent, 1, 0] } },
        delivered: { $sum: { $cond: [{ $and: [sent, delivered] }, 1, 0] } },
      },
    },
  ]);
  return counts ?? { total: 0, failed: 0, sent: 0, delivered: 0 };
}

export const getRecentNotifications = (departmentId: string) =>
  Notification.aggregate<
    Pick<
      INotification,
      "_id" | "renderedSubject" | "channel" | "status" | "createdAt"
    > & { firstRecipient?: string; recipientCount: number }
  >([
    { $match: { departmentId: new Types.ObjectId(departmentId) } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $limit: 5 },
    {
      $project: {
        renderedSubject: 1,
        channel: 1,
        status: 1,
        createdAt: 1,
        firstRecipient: { $arrayElemAt: ["$recipients.address", 0] },
        recipientCount: { $size: { $ifNull: ["$recipients", []] } },
      },
    },
  ]).exec();
