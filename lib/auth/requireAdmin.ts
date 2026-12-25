import { getAdminSession } from "./session";
export async function requireAdmin(request?: Request) {
  const key = request?.headers.get("x-api-key");
  if (key && key === process.env.ADMIN_API_KEY) return "api";
  if (await getAdminSession()) return process.env.ADMIN_USERNAME || "admin";
  throw new Error("UNAUTHORIZED: Admin access required");
}
