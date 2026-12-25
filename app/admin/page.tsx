import Link from "next/link";
import { overview } from "@/services/adminReport.service";
import {
  filters,
  Heading,
  Cards,
  Filters,
  panel,
  date,
  Invalid,
  type Props,
} from "./shared";
import Charts from "./metrics/components/Charts";
import { query } from "@/lib/adminReport";
export default async function Overview(props: Props) {
  const raw = await filters(props);
  if (!raw) return <Invalid />;
  const f = query.parse({ days: raw.days });
  const { report, active, top, failures } = await overview(f);
  return (
    <>
      <Heading
        title="Overview"
        subtitle="Notification activity across the university"
      >
        <Filters f={f} />
      </Heading>
      <Cards
        entries={{
          "Active departments": active,
          Notifications: report.summary.total,
          "Delivery rate": report.summary.totalSent
            ? report.summary.deliverabilityRate + "%"
            : "—",
          Failed: report.totals.failed,
        }}
      />
      <Charts report={report} />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panel}>
          <h2 className="mb-3 text-lg font-semibold">
            Most active departments
          </h2>
          {!top.length && "No activity"}
          {top.map((d) => (
            <Link
              className="flex justify-between gap-3 border-b border-slate-100 py-3 text-sm hover:text-blue-700"
              key={String(d._id)}
              href={"/admin/metrics?days=" + f.days + "&departmentId=" + d._id}
            >
              {d.name || "Unknown department"}
              <strong>{d.count}</strong>
            </Link>
          ))}
        </section>
        <section className={panel}>
          <h2 className="mb-3 text-lg font-semibold">Recent failures</h2>
          {!failures.length && "No failures"}
          {failures.map((n) => (
            <p
              key={String(n._id)}
              className="flex flex-wrap justify-between gap-2 border-b border-slate-100 py-3 text-sm"
            >
              {n.departmentId?.name} · {n.channel}
              <span className="text-slate-500">{date(n.createdAt)}</span>
            </p>
          ))}
          <Link
            className="mt-4 block text-sm text-blue-800"
            href={"/admin/history?status=failed&days=" + f.days}
          >
            View failure history →
          </Link>
        </section>
      </div>
    </>
  );
}
