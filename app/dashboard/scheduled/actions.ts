"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import dbConnect from "@/lib/dbConnect";
import { updateScheduledNotification } from "@/services/notification.service";

export async function changeSchedule(
  id: string,
  previous: string,
  action: "cancel" | "reschedule",
  next?: string,
) {
  const session = await getSession();
  if (!session?.departmentId) return "Your session expired. Sign in again.";
  try {
    await dbConnect();
    const changed = await updateScheduledNotification(
      session.departmentId,
      id,
      previous,
      action,
      next,
    );
    if (!changed)
      return "The schedule has changed or delivery has started. Refresh the page.";
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("VALIDATION_ERROR: ")
    )
      return error.message.slice(18);
    console.error("Schedule update failed", error);
    return "Unable to update the schedule. Please try again.";
  }
  revalidatePath("/dashboard/scheduled");
  return null;
}
