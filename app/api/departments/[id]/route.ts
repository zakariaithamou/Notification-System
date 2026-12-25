import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import {
  getDepartmentByIdService,
  updateDepartmentService,
} from "@/services/department.service";
import { handleErrorResponse } from "@/utils/apiResponse";
import { requireAuth } from "@/lib/auth/requireAuth";
import { getAdminSession } from "@/lib/auth/session";
import Department from "@/db/models/Department";

async function hasAdminAccess(req: NextRequest) {
  const adminSession = await getAdminSession();
  const apiKey = req.headers.get("x-api-key");
  const adminKey = process.env.ADMIN_API_KEY;

  return (
    adminSession?.role === "admin" ||
    Boolean(apiKey && adminKey && apiKey === adminKey)
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await dbConnect();

    const resolvedParams = await params;
    const departmentId = resolvedParams.id;

    const isSelfRequest = departmentId === "me";

    if (!isSelfRequest && (await hasAdminAccess(req))) {
      const department = await Department.findById(departmentId)
        .select("-apiKeyHash -password -otpCode -otpExpiry -trustedDevices")
        .lean();

      if (!department) {
        return NextResponse.json(
          { success: false, error: "Not found" },
          { status: 404 },
        );
      }
      return NextResponse.json(
        { success: true, data: department },
        { status: 200 },
      );
    }

    const sessionDeptId = await requireAuth();
    const targetId = isSelfRequest ? sessionDeptId : departmentId;

    const department = await getDepartmentByIdService(targetId, sessionDeptId);
    return NextResponse.json(
      {
        success: true,
        data: department,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    return handleErrorResponse(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await dbConnect();

    if (!(await hasAdminAccess(req))) {
      return NextResponse.json(
        { success: false, error: "UNAUTHORIZED: Admin access required" },
        { status: 401 },
      );
    }

    const resolvedParams = await params;
    const departmentId = resolvedParams.id;
    const body = await req.json();

    const department = await updateDepartmentService(departmentId, body);

    return NextResponse.json(
      {
        success: true,
        message: "Department updated successfully.",
        data: department,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    return handleErrorResponse(error);
  }
}
