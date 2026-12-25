import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminToken } from "@/lib/auth/adminToken";
export async function middleware(req: NextRequest) {
  if (
    req.nextUrl.pathname != "/admin/login" &&
    !(await verifyAdminToken(req.cookies.get("admin_session")?.value))
  )
    return NextResponse.redirect(new URL("/admin/login", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/admin/:path*"] };
