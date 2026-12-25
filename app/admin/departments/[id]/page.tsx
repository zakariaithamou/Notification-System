import { authorize, Heading, Cards, date, panel } from "../../shared";
import {
  idSchema,
  getDepartmentByIdService,
} from "@/services/department.service";
import { metrics } from "@/services/adminReport.service";
import { query } from "@/lib/adminReport";
import { notFound } from "next/navigation";
import Link from "next/link";
import Credentials from "./Credentials";
import Settings from "./Settings";
export default async function Detail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await authorize();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const d = await getDepartmentByIdService(id).catch((e) => {
    if (e.message.startsWith("NOT_FOUND_ERROR")) notFound();
    throw e;
  });
  const { summary, totals } = await metrics(
    query.parse({ departmentId: id, days: 30 }),
  );
  return (
    <>
      <Link className="text-sm text-blue-800" href="/admin/departments">
        ← Departments
      </Link>
      <Heading
        title={d.name}
        subtitle={
          "Created " +
          date(d.createdAt) +
          (d.updatedAt ? " · Updated " + date(d.updatedAt) : "")
        }
      >
        <Link
          href={"/admin/metrics?days=30&departmentId=" + id}
          className="text-sm font-semibold text-blue-800"
        >
          View metrics →
        </Link>
      </Heading>
      <Cards
        entries={{
          "Last 30 days": summary.total,
          Sent: summary.totalSent,
          Failed: totals.failed,
          "Delivery rate": summary.totalSent
            ? summary.deliverabilityRate + "%"
            : "—",
        }}
      />
      <section className={panel}>
        <h2 className="mb-3 text-xl font-semibold">Programme</h2>
        {d.programType === "licence_master"
          ? "Licence / Master"
          : "Prépa / Ingénieur"}
        {Object.entries(d.filieres ?? {}).map(([cycle, tracks]) =>
          tracks.length ? (
            <p className="mt-2 text-sm capitalize" key={cycle}>
              {cycle} ·{" "}
              {tracks
                .map(
                  (t: { name: string; code: string }) =>
                    t.name + " (" + t.code + ")",
                )
                .join(", ")}
            </p>
          ) : null,
        )}
      </section>
      <Settings
        key={String(d.updatedAt)}
        id={id}
        email={d.contactEmail}
        enabled={d.active}
        allowed={d.allowedChannels}
      />
      <Credentials id={id} revoked={!!d.apiKeyRevoked} />
    </>
  );
}
