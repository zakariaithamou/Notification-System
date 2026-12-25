import { adminLogin } from "@/services/audit.service";
import { createAdminSession } from "@/lib/auth/session";
import { handleErrorResponse } from "@/utils/apiResponse";
export async function POST(req: Request) {
  try {
    const { username, apiKey } = await req.json();
    const ok = await adminLogin(username, apiKey);
    if (ok === "limited")
      return Response.json(
        {
          success: false,
          error: "Too many attempts. Try again in five minutes.",
        },
        { status: 429 },
      );
    if (!ok)
      return Response.json(
        { success: false, error: "Invalid credentials" },
        { status: 401 },
      );
    await createAdminSession();
    return Response.json({ success: true });
  } catch (error) {
    return handleErrorResponse(error);
  }
}
