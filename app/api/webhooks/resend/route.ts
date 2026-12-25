import { Resend } from "resend";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Notification from "@/db/models/Notification";
import { getBounceInfo } from "@/lib/faildMessages";

// Force dynamic so this route is never cached
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "Webhook not configured" },
        { status: 503 },
      );
    }
    const raw = await req.text();
    let event;
    try {
      event = await new Resend(process.env.RESEND_API_KEY).webhooks.verify({
        payload: raw,
        headers: {
          id: req.headers.get("svix-id") ?? "",
          timestamp: req.headers.get("svix-timestamp") ?? "",
          signature: req.headers.get("svix-signature") ?? "",
        },
        webhookSecret,
      });
    } catch {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
    const { type, data } = event;
    if (!("email_id" in data) || !data.email_id) {
      return NextResponse.json({ message: "Event ignored" });
    }
    const providerId = data.email_id;

    // 2. Map Resend's event string to your NotificationStatus enum
    let newStatus = "";
    switch (type) {
      case "email.delivered":
        newStatus = "delivered";
        break;
      case "email.failed":
      case "email.bounced":
        newStatus = "failed";
        break;
      case "email.opened":
        newStatus = "opened";
        break;
      case "email.complained":
        newStatus = "failed";
        break;
      default:
        return NextResponse.json(
          { message: "Event ignored but received" },
          { status: 200 },
        );
    }

    // 3. Update the database
    await dbConnect();

    const occurredAt = new Date(event.created_at);
    const field =
      newStatus === "opened"
        ? "openedAt"
        : newStatus === "delivered"
          ? "deliveredAt"
          : "failedAt";
    const fields: Record<string, unknown> = {
      "providerId.$.status": newStatus,
    };
    if (newStatus === "failed") {
      const bounce = type === "email.bounced" ? data.bounce : undefined;
      const info = getBounceInfo(bounce?.type, bounce?.subType);
      fields["providerId.$.failedDetails"] = {
        type: bounce?.type ?? type,
        subType: bounce?.subType ?? "Unknown",
        message: info.message,
        suggestedActions: info.actions,
      };
    }
    // A delayed delivery receipt must not downgrade a recorded open or failure.
    const allowed =
      newStatus === "delivered"
        ? ["sent", "delivered"]
        : newStatus === "opened"
          ? ["sent", "delivered", "opened"]
          : null;
    const timestamps = { ["providerId.$." + field]: occurredAt };
    let updatedNotification = await Notification.findOneAndUpdate(
      {
        providerId: {
          $elemMatch: {
            id: providerId,
            ...(allowed ? { status: { $in: allowed } } : {}),
          },
        },
      },
      { $set: fields, $min: timestamps, $inc: { __v: 1 } },
      { new: true },
    );
    if (!updatedNotification && allowed) {
      updatedNotification = await Notification.findOneAndUpdate(
        { "providerId.id": providerId },
        { $min: timestamps, $inc: { __v: 1 } },
        { new: true },
      );
    }
    if (!updatedNotification) {
      // The email worker can still be persisting the batch's provider IDs.
      return NextResponse.json(
        { error: "Notification not available yet" },
        { status: 503 },
      );
    }

    type NotificationStatusValue = "sent" | "delivered" | "opened" | "failed";

    // Priority is only used as a tie-breaker when two statuses have equal counts
    const STATUS_PRIORITY: Record<NotificationStatusValue, number> = {
      failed: 0,
      sent: 1,
      delivered: 2,
      opened: 3,
    };

    const evaluateParentStatus = (
      recipients: { status: string }[] | undefined,
      currentStatus: string,
    ): string => {
      if (!recipients || recipients.length === 0) return currentStatus;

      // Recompute counts fresh from the array every time (source of truth)
      const counts: Record<NotificationStatusValue, number> = {
        sent: 0,
        delivered: 0,
        opened: 0,
        failed: 0,
      };

      for (const r of recipients) {
        if (r.status in counts) {
          counts[r.status as NotificationStatusValue] += 1;
        }
      }

      const statuses = Object.keys(counts) as NotificationStatusValue[];

      return statuses.reduce((winner, status) => {
        if (counts[status] > counts[winner]) return status;
        if (
          counts[status] === counts[winner] &&
          STATUS_PRIORITY[status] > STATUS_PRIORITY[winner]
        ) {
          return status;
        }
        return winner;
      });
    };

    const newParentStatus = evaluateParentStatus(
      updatedNotification.providerId,
      updatedNotification.status,
    );

    // Update status atomically (avoids overwriting concurrent webhook updates)
    if (updatedNotification.status !== newParentStatus) {
      await Notification.updateOne(
        { _id: updatedNotification._id, __v: updatedNotification.__v },
        {
          $set: { status: newParentStatus },
        },
      );
    }

    // 4. Always return a 200 OK so Resend considers the webhook delivered
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Webhook processing error:", error);
    // Return a 500 error if our server actually crashed
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
