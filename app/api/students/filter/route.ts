import { getSession } from "@/lib/auth/session";
import { verifyApiKey } from "@/utils/verifyApiKey";
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Student from "@/db/models/Student";
import { handleErrorResponse } from "@/utils/apiResponse";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const session = await getSession();
    const key = req.headers.get("x-api-key");
    const departmentId =
      session?.departmentId ||
      (key ? String((await verifyApiKey(key))._id) : null);
    if (!departmentId) throw new Error("UNAUTHORIZED: Sign in required");
    const body = await req.json();
    if (body.departmentId && body.departmentId !== departmentId)
      throw new Error("UNAUTHORIZED: Department mismatch");
    const { cycle, annee, filiere } = body;

    // 2. Build the query object dynamically
    // departmentId is always required so a department only emails its own students
    interface StudentQuery {
      departmentId: string;
      cycle?: "preparatoire" | "ingenieur" | "licence" | "master";
      annee?: number;
      filiere?: string;
    }

    const query: StudentQuery = { departmentId };

    if (cycle) query.cycle = cycle;
    if (annee) query.annee = annee;
    if (filiere) query.filiere = filiere.toUpperCase();

    // 3. Fetch only the fields needed for sending emails to save memory
    const targetStudents = await Student.find(query).select(
      "email firstName lastName",
    );

    // 4. Return the filtered list
    return NextResponse.json(
      { success: true, count: targetStudents.length, data: targetStudents },
      { status: 200 },
    );
  } catch (error: unknown) {
    return handleErrorResponse(error);
  }
}
