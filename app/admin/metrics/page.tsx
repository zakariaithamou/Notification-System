import { filters, Heading, Filters, Invalid, type Props } from "../shared";
import { directory, departmentMetrics } from "@/services/adminReport.service";
import Charts from "./components/Charts";
export default async function Metrics(props: Props) {
  const f = await filters(props);
  if (!f) return <Invalid />;
  f.status = "all";
  const list = await directory();
  const { total, departments } = await departmentMetrics(f, list);
  return (
    <>
      <Heading
        title="Metrics"
        subtitle="Delivery rate measures confirmed deliveries among sent notifications."
      />
      <Filters f={f} list={list} />
      <Charts
        key={f.days + f.channel}
        title="University total"
        report={total}
      />
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">
          Department activity
        </h2>
        <p className="text-sm text-slate-500">
          The department filter applies here. The university total always
          includes all departments.
        </p>
        <div className="grid items-start gap-5 xl:grid-cols-2">
          {departments.map((d) => (
            <Charts
              key={d.id + f.days + f.channel}
              title={d.name}
              report={d.report}
              compact
            />
          ))}
        </div>
        {!departments.length && <p>No matching departments.</p>}
      </section>
    </>
  );
}
