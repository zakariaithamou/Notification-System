import amqp from "amqplib";
import dbConnect from "@/lib/dbConnect";
import Notification from "@/db/models/Notification";
import { QUEUE_NAME } from "@/lib/queues/rabbitmq";
async function queue() {
  const conn = await amqp.connect(
    process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5672",
    { timeout: 4000 },
  );
  conn.on("error", () => {});
  try {
    const ch = await conn.createChannel();
    ch.on("error", () => {});
    return await ch.checkQueue(QUEUE_NAME);
  } finally {
    await conn.close().catch(() => {});
  }
}
async function database() {
  const conn = await dbConnect();
  await conn.db!.admin().ping();
  const overdue = await Notification.countDocuments({
    status: "scheduled",
    scheduledAt: { $lt: new Date(Date.now() - 120000) },
  });
  return { overdue };
}
export async function health() {
  const [db, broker] = await Promise.all([
    database().catch(() => null),
    queue().catch(() => null),
  ]);
  return { db, broker };
}
