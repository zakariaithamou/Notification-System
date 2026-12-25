import { authorize, Heading, Cards, button, panel, date } from "../shared";
import { health } from "@/services/adminHealth.service";
export default async function Health() {
  await authorize();
  const { db, broker } = await health();
  return (
    <>
      <Heading
        title="System health"
        subtitle={"Checked " + date(new Date()) + " · Casablanca time"}
      >
        <a className={button} href="/admin/health">
          Refresh
        </a>
      </Heading>
      <Cards
        entries={{
          MongoDB: db ? "Connected" : "Unavailable",
          "Email queue": broker
            ? broker.messageCount + " waiting"
            : "Unavailable",
          "Email consumers": broker?.consumerCount ?? "Unknown",
          "Overdue schedules": db?.overdue ?? "Unknown",
        }}
      />
      <section className={panel}>
        <h2 className="mb-3 font-semibold">Dispatch checks</h2>
        {!db && <p>Database check failed. Check MongoDB connectivity.</p>}
        {!broker && <p>RabbitMQ or the email queue is unavailable.</p>}
        {broker?.consumerCount === 0 && (
          <p>No active email consumers. Check the email worker.</p>
        )}
        {!!db?.overdue && (
          <p>
            Some schedules are more than two minutes overdue. Check the
            scheduler.
          </p>
        )}
        <p className="mt-3 text-sm text-slate-500">
          Queue depth counts messages waiting for a consumer. Overdue schedules
          are an indirect check of the scheduler.
        </p>
      </section>
    </>
  );
}
