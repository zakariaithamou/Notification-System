import { recordActivity } from "@/services/departmentActivity.service";
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Department from "@/db/models/Department";
import { verifyPassword } from "@/utils/password";
import { sendOtpEmail } from "@/lib/auth/sendOtpEmail";
import { handleErrorResponse } from "@/utils/apiResponse";
import { createSession } from "@/lib/auth/session";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    // 1. Extract credentials from the request body
    const { email, password } = await req.json();

    if (
      typeof email !== "string" ||
      !email ||
      typeof password !== "string" ||
      !password
    ) {
      throw new Error("VALIDATION_ERROR: Email and password are required");
    }

    // 2. Find the department
    // 2. Find the department (pulling the hidden password AND trusted devices)
    const department = await Department.findOne({
      contactEmail: email,
      active: true,
    }).select("+passwordHash +trustedDevices");

    // Use the exact same error message for both wrong email and wrong password
    // so attackers cannot guess which emails exist in your system.
    if (
      !department ||
      (department.passwordExpiresAt &&
        department.passwordExpiresAt <= new Date())
    ) {
      if (department)
        await recordActivity(String(department._id), "login", false);
      throw new Error("UNAUTHORIZED: Invalid credentials");
    }

    // 3. Compare the entered password with the hashed password in the DB
    const isMatch = await verifyPassword(password, department.passwordHash);
    if (!isMatch) {
      if (department)
        await recordActivity(String(department._id), "login", false);
      throw new Error("UNAUTHORIZED: Invalid credentials");
    }

    // ---------------------------------------------------------
    //  CHECK FOR TRUSTED DEVICE
    // ---------------------------------------------------------
    const trustedCookie = req.cookies.get("trusted_device")?.value;

    if (
      trustedCookie &&
      department.trustedDevices &&
      department.trustedDevices.length > 0
    ) {
      // Hash the cookie from the browser to compare it safely to the DB
      const tokenHash = crypto
        .createHash("sha256")
        .update(trustedCookie)
        .digest("hex");

      // Look for a matching, unexpired device in the array
      const isValidDevice = department.trustedDevices.some(
        (device) =>
          device.tokenHash === tokenHash && device.expiresAt > new Date(),
      );

      if (isValidDevice && !department.passwordExpiresAt) {
        // SUCCESS! Device recognized. Skip OTP and log them in instantly.
        await createSession(
          department._id.toString(),
          department.sessionVersion,
        );

        await recordActivity(String(department._id), "login");
        return NextResponse.json(
          {
            success: true,
            status: "LOGGED_IN", // Frontend will check for this status
            message: "Welcome back, device recognized",
          },
          { status: 200 },
        );
      }
    }

    // 4. Generate a random 6-digit OTP code
    const otpCode = crypto.randomInt(100000, 1000000).toString();

    // 5. Set expiration to 10 minutes from exactly right now
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    // 6. Save the code and expiry directly to the department document

    department.otp = {
      codeHash: crypto.createHash("sha256").update(otpCode).digest("hex"),
      expiresAt: otpExpiry,
      attempts: 0,
    };
    const saved = await Department.updateOne(
      {
        _id: department._id,
        active: true,
        passwordHash: department.passwordHash,
        contactEmail: department.contactEmail,
      },
      { $set: { otp: department.otp } },
    );
    if (!saved.matchedCount)
      throw new Error("UNAUTHORIZED: Please sign in again");

    // 7. Send the email using the Resend utility you built
    await sendOtpEmail(department.contactEmail, otpCode);

    // 8. Return success and instruct the frontend to show the OTP screen
    return NextResponse.json(
      {
        success: true,
        status: "OTP_REQUIRED",
        message: "Verification code sent successfully",
        email: department.contactEmail,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    // This perfectly catches your thrown Errors and formats them
    return handleErrorResponse(error);
  }
}
