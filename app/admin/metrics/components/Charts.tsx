"use client";
import { useState } from "react";
import { PieChart, Pie, Tooltip, ResponsiveContainer } from "recharts";
import MetricsCard, {
  ALL_STATUS_KEYS,
  STATUS_STYLES,
  type StatusKey,
  type MetricDataset,
} from "./MetricsCard";
export default function Charts({
  report,
  title = "Notification activity",
  compact = false,
}: {
  title?: string;
  compact?: boolean;
  report: MetricDataset & { totals: Record<StatusKey, number> };
}) {
  const [selected, set] = useState(ALL_STATUS_KEYS);
  const all = selected.length === ALL_STATUS_KEYS.length;
  function toggle(key: StatusKey | "all") {
    if (key === "all") set(ALL_STATUS_KEYS);
    else if (all) set([key]);
    else if (selected.includes(key)) {
      if (selected.length > 1) set(selected.filter((x) => x !== key));
    } else set([...selected, key]);
  }
  const data = ALL_STATUS_KEYS.map((k) => ({
    name: STATUS_STYLES[k].label,
    value: report.totals[k],
    fill: STATUS_STYLES[k].color,
  })).filter((x) => x.value);
  if (!data.length)
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-800">{title}</h2>
        <p className="mt-3 text-sm text-slate-500">
          No notifications for this period.
        </p>
      </section>
    );
  const chart = (
    <MetricsCard
      title={title}
      dataset={report}
      selectedEvents={selected}
      activeStatuses={selected}
      toggleEvent={toggle}
      isAllSelected={all}
    />
  );
  if (compact) return chart;
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {chart}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Status distribution</h2>
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              innerRadius="60%"
              outerRadius="92%"
              paddingAngle={2}
            />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        {data.map((d) => (
          <div key={d.name} className="flex items-center gap-2 py-1 text-sm">
            <span
              className="size-2 rounded-full"
              style={{ background: d.fill }}
            />
            {d.name}
            <strong className="ml-auto">{d.value}</strong>
          </div>
        ))}
      </section>
    </div>
  );
}
