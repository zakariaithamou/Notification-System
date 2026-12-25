import { requireAdmin } from "@/lib/auth/requireAdmin";
import { query } from "@/lib/adminReport";
import { metrics } from "@/services/adminReport.service";
import { handleErrorResponse } from "@/utils/apiResponse";
export async function GET(req: Request) {
  try {
    await requireAdmin();
    const filter = query.parse(
      Object.fromEntries(new URL(req.url).searchParams),
    );
    return Response.json({ success: true, data: await metrics(filter) });
  } catch (error) {
    return handleErrorResponse(error);
  }
}
