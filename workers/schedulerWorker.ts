import { config } from "dotenv";
import cron from "node-cron";
import amqp from "amqplib";
import type { QueuePayload } from "@/lib/queues/rabbitmq";

config({ path: ".env.local", quiet: true });

async function start() {
  // Load environment-dependent modules after reading local development settings.
  const { default: dbConnect } = await import("@/lib/dbConnect");
  const { QUEUE_NAME } = await import("@/lib/queues/rabbitmq");
  const { releaseDueEmails } = await import("@/services/scheduler.service");
  await dbConnect();

  async function tick() {
    let connection: amqp.ChannelModel | undefined;
    let channel: amqp.ConfirmChannel | undefined;
    async function publish(payload: QueuePayload) {
      // Open at most one connection per non-empty batch.
      if (!channel) {
        connection = await amqp.connect(
          process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5672",
          { timeout: 10000 },
        );
        connection.on("error", (err) =>
          console.error("Scheduler connection error", err),
        );
        channel = await connection.createConfirmChannel();
        channel.on("error", (err) =>
          console.error("Scheduler channel error", err),
        );
        await channel.assertQueue(QUEUE_NAME, { durable: true });
      }
      channel.sendToQueue(QUEUE_NAME, Buffer.from(JSON.stringify(payload)), {
        persistent: true,
      });
      await channel.waitForConfirms();
    }
    try {
      const count = await releaseDueEmails(publish);
      if (count) console.log(`Queued ${count} scheduled email notifications`);
    } catch (error) {
      console.error("Scheduled email dispatch failed", error);
    } finally {
      await connection
        ?.close()
        .catch((error: unknown) =>
          console.error("Scheduler close failed", error),
        );
    }
  }

  await tick();
  cron.schedule("*/30 * * * * *", tick, { noOverlap: true });
  console.log("Email scheduler running every 30 seconds");
}

start().catch((error) => {
  console.error("Scheduler startup failed", error);
  process.exit(1);
});
