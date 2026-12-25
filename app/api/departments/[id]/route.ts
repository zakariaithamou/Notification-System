import { requireAdmin } from "@/lib/auth/requireAdmin";
import { getSession } from "@/lib/auth/session";
import {
  credentials,
  getDepartmentByIdService,
  updateDepartmentService,
} from "@/services/department.service";
import { handleErrorResponse } from "@/utils/apiResponse";
type Context = { params: Promise<{ id: string }> };
export async function GET(req: Request, { params }: Context) {
  try {
    const { id } = await params;
    const own = (await getSession())?.departmentId;
    if (id === "me" && !own) throw new Error("UNAUTHORIZED: Sign in required");
    if (id !== "me" && id !== own) await requireAdmin(req);
    return Response.json({
      success: true,
      data: await getDepartmentByIdService(id === "me" ? own! : id),
    });
  } catch (error) {
    return handleErrorResponse(error);
  }
}
export async function PUT(req: Request, { params }: Context) {
  try {
    const actor = await requireAdmin(req);
    const data = await updateDepartmentService(
      (await params).id,
      await req.json(),
      actor,
    );
    return Response.json({ success: true, data });
  } catch (error) {
    return handleErrorResponse(error);
  }
}
export async function POST(req: Request, { params }: Context) {
  try {
    const actor = await requireAdmin(req);
    const data = await credentials(
      (await params).id,
      (await req.json()).action,
      actor,
    );
    return Response.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleErrorResponse(error);
  }
}
