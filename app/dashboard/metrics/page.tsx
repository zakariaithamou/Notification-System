"use client";

import { useEffect, useState, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

type Channel = "all" | "email" | "sms" | "push" | "whatsapp";

type StatusKey =
  | "pending"
  | "sending"
  | "sent"
  | "delivered"
  | "opened"
  | "failed"
  | "retrying"
  | "cancelled";

type DayBucket = {
  date: string;
} & Record<StatusKey, number>;

interface SummaryMetrics {
  total: number;
  totalSent: number;
  deliverabilityRate: number;
}

interface MetricsResponseData {
  statusDistribution: Record<StatusKey, number>;
  summary: SummaryMetrics;
  timeline: DayBucket[];
}

interface ApiResponse {
  success: boolean;
  data?: MetricsResponseData;
  message?: string;
}

interface StatusConfig {
  label: string;
  color: string;
}

const STATUS_STYLES: Record<StatusKey, StatusConfig> = {
  sent: { label: "Sent", color: "#2563eb" },
  delivered: { label: "Delivered", color: "#10b981" },
  opened: { label: "Opened", color: "#0891b2" },
  failed: { label: "Failed", color: "#ef4444" },
  sending: { label: "Sending", color: "#6366f1" },
  pending: { label: "Pending", color: "#eab308" },
  retrying: { label: "Retrying", color: "#9333ea" },
  cancelled: { label: "Cancelled", color: "#9ca3af" },
};

const ALL_STATUS_KEYS = Object.keys(STATUS_STYLES) as StatusKey[];

const DAY_OPTIONS: readonly number[] = [7, 15, 30, 90];

const CHANNEL_OPTIONS: ReadonlyArray<{ value: Channel; label: string }> = [
  { value: "all", label: "All channels" },
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "push", label: "Push" },
  { value: "whatsapp", label: "WhatsApp" },
];

function isChannel(value: string): value is Channel {
  return CHANNEL_OPTIONS.some((option) => option.value === value);
}

interface TooltipPayload {
  value: number;
  name: string;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload) {
    // 1. Filter out any statuses that have 0 notifications
    const activeData = payload.filter((entry) => entry.value > 0);

    return (
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
        {/* The Date (e.g., Aug 07) */}
        <p className="mb-3 text-sm font-semibold text-gray-700 border-b pb-2">
          {label}
        </p>

        {/* 2. If everything is 0, show the fallback message */}
        {activeData.length === 0 ? (
          <p className="text-sm text-gray-500 italic">
            No matching notifications
          </p>
        ) : (
          /* 3. Otherwise, map through only the non-zero statuses */
          <div className="flex flex-col gap-1.5">
            {activeData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2 text-sm">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: entry.color }}
                ></span>
                <span className="text-gray-600 font-medium">{entry.name}:</span>
                <span className="font-bold text-gray-900">{entry.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  return null;
};

export default function MetricsPage() {
  const router = useRouter();

  const [days, setDays] = useState<number>(15);
  const [channel, setChannel] = useState<Channel>("all");

  const [data, setData] = useState<MetricsResponseData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatuses, setSelectedStatuses] =
    useState<StatusKey[]>(ALL_STATUS_KEYS);

  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      try {
        const res = await fetch(
          `/api/notifications/metrics?days=${days}&channel=${channel}`,
          {
            signal: controller.signal,
          },
        );
        if (res.status === 401) {
          router.push("/");
          return;
        }

        const responseData: ApiResponse = await res.json();

        if (controller.signal.aborted) return;
        if (res.ok && responseData.success && responseData.data) {
          setData(responseData.data);
        } else {
          setError(responseData.message ?? "Failed to load metrics.");
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        console.error("Failed to fetch metrics", err);
        setError("Failed to load metrics.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [days, channel, router]);

  const handleChannelChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (isChannel(val)) {
      setChannel(val);
      setLoading(true);
      setError(null);
    }
  };

  const handleDaysChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = Number(e.target.value);
    if (!isNaN(val)) {
      setDays(val);
      setLoading(true);
      setError(null);
    }
  };

  // Toggles a single status button on/off
  const toggleStatus = (status: StatusKey) => {
    setSelectedStatuses((prev) => {
      // If "All statuses" is currently active, clicking a specific status should isolate just that one
      if (prev.length === ALL_STATUS_KEYS.length) {
        return [status];
      }

      // Otherwise, toggle it normally
      if (prev.includes(status)) {
        // Prevent unchecking the very last item
        if (prev.length === 1) return prev;
        return prev.filter((s) => s !== status);
      }

      return [...prev, status];
    });
  };

  const activeStatuses = ALL_STATUS_KEYS.filter((status) =>
    selectedStatuses.includes(status),
  );

  // Helper variable to know if we are in "All statuses" mode
  const isAllSelected = selectedStatuses.length === ALL_STATUS_KEYS.length;

  const total = data?.summary.total ?? 0;
  const counts = data?.statusDistribution;
  const number = new Intl.NumberFormat("en-US");
  const slices = ALL_STATUS_KEYS.filter((key) => counts?.[key]).map((key) => ({
    name: STATUS_STYLES[key].label,
    fill: STATUS_STYLES[key].color,
    value: counts![key],
  }));
  const cards = [
    [
      "Total notifications",
      number.format(total),
      "Created in the selected period.",
      "text-blue-900",
    ],
    [
      "Delivered",
      number.format((counts?.delivered ?? 0) + (counts?.opened ?? 0)),
      "Includes notifications already opened.",
      "text-emerald-700",
    ],
    [
      "Failed",
      number.format(counts?.failed ?? 0),
      "Currently failed and may need attention.",
      "text-red-600",
    ],
    [
      "Delivery rate",
      data?.summary.totalSent ? data.summary.deliverabilityRate + "%" : "N/A",
      "Confirmed deliveries as a share of sends.",
      "text-indigo-700",
    ],
  ];
  const panel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
  const select =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm";
  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-blue-900">
              Notification metrics
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Choose a channel and creation period to update all metrics.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Channel"
              className={select}
              value={channel}
              onChange={handleChannelChange}
            >
              {CHANNEL_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Creation period"
              className={select}
              value={days}
              onChange={handleDaysChange}
            >
              {DAY_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  Last {d} days
                </option>
              ))}
            </select>
          </div>
        </header>
        {loading ? (
          <p role="status">Loading metrics...</p>
        ) : error ? (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        ) : (
          <>
            <section
              aria-label="Key metrics"
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              {cards.map(([title, value, description, color]) => (
                <article key={title} className={panel}>
                  <h2 className="text-sm font-medium text-slate-700">
                    {title}
                  </h2>
                  <p
                    className={`my-2 text-3xl font-semibold tracking-tight tabular-nums ${color}`}
                  >
                    {value}
                  </p>
                  <p className="text-sm text-slate-500">{description}</p>
                </article>
              ))}
            </section>
            {!total ? (
              <p className={panel}>
                No notifications match these filters. Try another channel or a
                longer period.
              </p>
            ) : (
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(320px,1fr)]">
                <section className={panel + " min-w-0"}>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Current status by creation date
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Each notification appears once on the day it was created.
                    Its status updates as delivery progresses.
                  </p>
                  <div
                    className="my-5 flex flex-wrap gap-2"
                    role="group"
                    aria-label="Visible statuses"
                  >
                    <button
                      aria-pressed={isAllSelected}
                      className="rounded-full border border-slate-200 px-3 py-1 text-xs aria-pressed:bg-blue-900 aria-pressed:text-white"
                      onClick={() => setSelectedStatuses(ALL_STATUS_KEYS)}
                    >
                      All statuses
                    </button>
                    {ALL_STATUS_KEYS.map((key) => (
                      <button
                        key={key}
                        aria-pressed={selectedStatuses.includes(key)}
                        onClick={() => toggleStatus(key)}
                        className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-500 aria-pressed:bg-slate-100 aria-pressed:text-slate-900"
                      >
                        <span
                          className="size-2 rounded-full"
                          style={{ background: STATUS_STYLES[key].color }}
                        />
                        {STATUS_STYLES[key].label}
                      </button>
                    ))}
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data?.timeline ?? []}>
                        <CartesianGrid
                          strokeDasharray="2 2"
                          vertical={false}
                          stroke="#f3f4f6"
                        />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 12, fill: "#64748b" }}
                          axisLine={false}
                          tickLine={false}
                          dy={10}
                        />
                        <YAxis
                          allowDecimals={false}
                          width={40}
                          tick={{ fontSize: 12, fill: "#64748b" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={<CustomTooltip />}
                          cursor={{
                            stroke: "#e5e7eb",
                            strokeWidth: 1,
                            fill: "transparent",
                          }}
                        />
                        {activeStatuses.map((status) => (
                          <Area
                            key={status}
                            type="monotone"
                            dataKey={status}
                            name={STATUS_STYLES[status].label}
                            stroke={STATUS_STYLES[status].color}
                            fill={STATUS_STYLES[status].color}
                            fillOpacity={0.06}
                            strokeWidth={1.5}
                            dot={false}
                            isAnimationActive={false}
                          />
                        ))}
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-4 text-xs text-slate-500">
                    When a notification moves to Opened, it leaves Delivered in
                    both charts. The Delivered card includes both statuses.
                  </p>
                </section>
                <section className={panel + " min-w-0"}>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Delivery status
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    See where each notification stands now. Each counts once.
                  </p>
                  <div className="relative my-3 h-56">
                    <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                      <strong className="text-xl text-slate-900">
                        {number.format(total)}
                      </strong>
                      <span className="text-xs text-slate-500">Total</span>
                    </div>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={slices}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="70%"
                          outerRadius="95%"
                          startAngle={90}
                          endAngle={-270}
                          paddingAngle={slices.length > 1 ? 2 : 0}
                          isAnimationActive={false}
                        />
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="divide-y divide-slate-100 text-sm text-slate-700">
                    {slices.map(({ name, value, fill }) => (
                      <li
                        key={name}
                        className="flex items-center gap-2 py-2 tabular-nums"
                      >
                        <span
                          className="size-2.5 rounded-full"
                          style={{ background: fill }}
                        />
                        {name}
                        <strong className="ml-auto">
                          {number.format(value)}
                        </strong>
                        <span className="w-16 text-right text-slate-500">
                          {((100 * value) / total).toFixed(1)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
