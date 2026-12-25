import { requireAdmin } from "@/lib/auth/requireAdmin";
import {
  createDepartmentService,
  getAllDepartmentsService,
} from "@/services/department.service";
import { handleErrorResponse } from "@/utils/apiResponse";
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const { items, ...pagination } = await getAllDepartmentsService(
      Object.fromEntries(new URL(req.url).searchParams),
    );
    return Response.json({ success: true, data: items, pagination });
  } catch (error) {
    return handleErrorResponse(error);
  }
}
export async function POST(req: Request) {
  try {
    const actor = await requireAdmin(req);
    const data = await createDepartmentService(await req.json(), actor);
    return Response.json(
      { success: true, data },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleErrorResponse(error);
  }
}
