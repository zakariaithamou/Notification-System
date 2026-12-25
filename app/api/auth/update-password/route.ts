import { recordActivity } from "@/services/departmentActivity.service";
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Department from "@/db/models/Department";
import { createSession, getSession } from "@/lib/auth/session";
import { hashPassword } from "@/utils/password";
import { handleErrorResponse } from "@/utils/apiResponse";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    // 1. Verify they have a valid session cookie
    const session = await getSession(true);
    if (!session) {
      throw new Error("UNAUTHORIZED: No active session found.");
    }
    const departmentId = session.departmentId;

    const { newPassword } = await req.json();
    if (
      typeof newPassword !== "string" ||
      !newPassword ||
      newPassword.length < 8
    ) {
      throw new Error(
        "VALIDATION_ERROR: Password must be at least 8 characters",
      );
    }

    const passwordHash = await hashPassword(newPassword);
    const result = await Department.findOneAndUpdate(
      {
        _id: departmentId,
        active: true,
        $expr: { $eq: [{ $ifNull: ["$sessionVersion", 0] }, session.version] },
      },
      {
        $set: { passwordHash },
        $unset: { passwordExpiresAt: 1, otp: 1 },
        $inc: { sessionVersion: 1 },
      },
      { new: false },
    );
    if (!result) throw new Error("UNAUTHORIZED: Sign in again");
    await createSession(departmentId, (result.sessionVersion ?? 0) + 1);
    await recordActivity(departmentId, "password");
    if (result.passwordExpiresAt) await recordActivity(departmentId, "login");

    return NextResponse.json(
      { success: true, message: "Password updated successfully." },
      { status: 200 },
    );
  } catch (error: unknown) {
    return handleErrorResponse(error);
  }
}
