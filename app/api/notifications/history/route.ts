import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { getSession } from "@/lib/auth/session";
import dbConnect from "@/lib/dbConnect";
import { getNotificationHistoryService } from "@/services/notification.service";
import { channels, statuses, periods } from "@/lib/notificationHistory";
import { handleErrorResponse } from "@/utils/apiResponse";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.departmentId || !Types.ObjectId.isValid(session.departmentId))
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const params = req.nextUrl.searchParams;
    const q = params.get("q")?.trim() ?? "";
    const channel = params.get("channel");
    const status = params.get("status");
    const days = Number(params.get("days"));
    const requested = Number(params.get("page") || 1);
    if (
      q.length > 120 ||
      (channel && !Object.hasOwn(channels, channel)) ||
      (status && !Object.hasOwn(statuses, status)) ||
      (params.has("days") && !periods.includes(days)) ||
      !Number.isSafeInteger(requested) ||
      requested < 1
    )
      return NextResponse.json(
        { error: "Invalid filters. Reset filters and try again." },
        { status: 400 },
      );

    await dbConnect();
    const history = await getNotificationHistoryService(session.departmentId, {
      q,
      channel,
      status,
      days,
      page: requested,
    });
    return NextResponse.json(history);
  } catch (error) {
    return handleErrorResponse(error);
  }
}
