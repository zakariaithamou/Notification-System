import Notification from "@/db/models/Notification";
import Department from "@/db/models/Department";
import type { QueuePayload } from "@/lib/queues/rabbitmq";

const leaseMs = 120_000;

export async function releaseDueEmails(
  publish: (payload: QueuePayload) => Promise<void>,
) {
  const now = new Date();
  let published = 0;
  for (let i = 0; i < 100; i++) {
    // A pending message with an expired lease was never confirmed by the publisher.
    const lease = new Date(Date.now() + leaseMs);
    const job = await Notification.findOneAndUpdate(
      {
        channel: "email",
        $or: [
          { status: "scheduled", scheduledAt: { $lte: now } },
          { status: "pending", dispatchLeaseUntil: { $lte: now } },
        ],
      },
      { $set: { status: "pending", dispatchLeaseUntil: lease } },
      { new: true, sort: { scheduledAt: 1 }, projection: { departmentId: 1 } },
    );
    if (!job) break;

    const claim = {
      _id: job._id,
      status: "pending" as const,
      dispatchLeaseUntil: lease,
    };
    const dept = await Department.findById(job.departmentId)
      .select("name contactEmail active")
      .lean();
    if (!dept?.active) {
      await Notification.updateOne(claim, {
        $set: { status: "failed", lastError: "Department missing or inactive" },
        $unset: { dispatchLeaseUntil: 1 },
      });
      continue;
    }

    // If publishing fails or this process stops, the lease expires for a later retry.
    await publish({
      notificationId: String(job._id),
      from: `${dept.name} <${dept.contactEmail}>`,
    });
    await Notification.updateOne(claim, { $unset: { dispatchLeaseUntil: 1 } });
    published++;
  }
  return published;
}
