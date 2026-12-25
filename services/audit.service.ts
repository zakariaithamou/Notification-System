import Event from "@/db/models/AdminEvent";
import dbConnect from "@/lib/dbConnect";
export async function audited<T>(
  actor: string,
  action: string,
  target: string,
  run: () => Promise<T>,
) {
  await dbConnect();
  const event = await Event.create({ actor, action, target });
  try {
    const result = await run();
    event.outcome = "completed";
    return result;
  } catch (error) {
    event.outcome = "failed";
    throw error;
  } finally {
    await event
      .save()
      .catch(() => console.error("Audit completion unavailable", event.id));
  }
}
export async function adminLogin(username: unknown, password: unknown) {
  await dbConnect();
  const actor = process.env.ADMIN_USERNAME;
  const secret = process.env.ADMIN_PASSWORD || process.env.ADMIN_API_KEY;
  if (!actor || !secret || username !== actor) return false;
  const since = new Date(Date.now() - 5 * 60000);
  const failures = await Event.countDocuments({
    action: "Sign in",
    actor,
    outcome: "failed",
    at: { $gte: since },
  });
  if (failures >= 10) return "limited";
  const ok = password === secret;
  await Event.create({
    actor,
    action: "Sign in",
    outcome: ok ? "completed" : "failed",
  });
  return ok;
}
