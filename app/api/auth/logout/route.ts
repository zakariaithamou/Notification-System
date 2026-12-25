import { destroySession, getSession } from "@/lib/auth/session";
import { recordActivity } from "@/services/departmentActivity.service";
export async function POST() {
  const session = await getSession().catch(() => null);
  await destroySession();
  if (session) await recordActivity(session.departmentId, "logout");
  return Response.json({ success: true });
}
