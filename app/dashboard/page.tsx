import Recipients from "@/app/dashboard/components/Recipients";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Mail,
  MessageSquare,
  MessageCircle,
  ChartNoAxesCombined,
  CheckCircle2,
  CircleAlert,
  FilePlus2,
  Files,
  Inbox,
  type LucideIcon,
} from "lucide-react";
import { getSession } from "@/lib/auth/session";
import dbConnect from "@/lib/dbConnect";
import { channels, statuses } from "@/lib/notificationHistory";
import {
  getOverviewDepartment,
  countDepartmentTemplates,
  getRecentNotifications,
  getWeeklySummary,
} from "@/services/overview.service";

const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm";
const history = "/dashboard/history";
const weekly = history + "?days=7";
const failures = weekly + "&status=failed";
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Casablanca",
});

function Skeleton({ height = "h-36" }: { height?: string }) {
  return (
    <div
      role="status"
      className={panel + " " + height + " motion-safe:animate-pulse p-5"}
    >
      <span className="sr-only">Loading overview</span>
      <div className="mb-5 h-4 w-2/5 rounded bg-slate-200" />
      <div className="mb-3 h-5 w-3/5 rounded bg-slate-100" />
      <div className="h-3 w-1/3 rounded bg-slate-100" />
    </div>
  );
}

const highlights = {
  blue: "hover:bg-blue-50 hover:border-blue-300 focus-visible:bg-blue-50",
  emerald:
    "hover:bg-emerald-50 hover:border-emerald-300 focus-visible:bg-emerald-50",
  red: "hover:bg-red-50 hover:border-red-300 focus-visible:bg-red-50",
  violet:
    "hover:bg-violet-50 hover:border-violet-300 focus-visible:bg-violet-50",
};

function Card({
  title,
  value,
  detail,
  icon: Icon,
  tone,
  highlight,
  href,
}: {
  title: string;
  value: string;
  detail: string | null;
  icon: LucideIcon;
  tone: string;
  highlight: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className={
        panel + " group p-4 transition hover:shadow-md sm:p-5 " + highlight
      }
    >
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <span className={"rounded-lg p-2 " + tone}>
          <Icon size={17} />
        </span>
        {title}
        <ArrowUpRight
          className="ml-auto hidden text-slate-400 group-hover:text-blue-700 sm:block"
          size={16}
        />
      </div>
      <div className="mt-4 text-3xl font-semibold tracking-tight text-blue-950 tabular-nums">
        {value}
      </div>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </Link>
  );
}

type Scope = { id: string; ready: Promise<unknown> };
async function load<T>(ready: Promise<unknown>, query: () => Promise<T>) {
  try {
    await ready;
    return await query();
  } catch (error) {
    console.error("Overview query failed", error);
    return null;
  }
}

async function Weekly({ id, ready }: Scope) {
  const stats = await load(ready, () => getWeeklySummary(id));
  const rate = stats?.sent
    ? (stats.delivered / stats.sent).toLocaleString("en-US", {
        style: "percent",
        maximumFractionDigits: 2,
      })
    : "N/A";
  return (
    <>
      <Card
        title="Notifications"
        value={stats?.total.toLocaleString("en-US") ?? "N/A"}
        detail={stats ? null : "Count unavailable"}
        icon={Bell}
        tone="bg-blue-50 text-blue-700"
        highlight={highlights.blue}
        href={weekly}
      />
      <Card
        title="Delivery rate"
        value={stats ? rate : "N/A"}
        detail={
          !stats ? "Rate unavailable" : stats.sent ? null : "No sends recorded"
        }
        icon={CheckCircle2}
        tone="bg-emerald-50 text-emerald-700"
        highlight={highlights.emerald}
        href="/dashboard/metrics"
      />
      <Card
        title="Failed"
        value={stats?.failed.toLocaleString("en-US") ?? "N/A"}
        detail={stats ? null : "Count unavailable"}
        icon={CircleAlert}
        tone="bg-red-50 text-red-700"
        highlight={highlights.red}
        href={failures}
      />
    </>
  );
}

async function Templates({ id, ready }: Scope) {
  const count = await load(ready, () => countDepartmentTemplates(id));
  return (
    <Card
      title="Total templates"
      value={count?.toLocaleString("en-US") ?? "N/A"}
      detail={count === null ? "Count unavailable" : null}
      icon={Files}
      tone="bg-violet-50 text-violet-700"
      highlight={highlights.violet}
      href="/dashboard/templates"
    />
  );
}

const channelIcons = {
  email: Mail,
  sms: MessageSquare,
  whatsapp: MessageCircle,
  push: Bell,
};

async function Profile({ id, ready }: Scope) {
  const dept = await load(ready, () => getOverviewDepartment(id));
  if (!dept)
    return (
      <p className={panel + " p-5"}>Department information unavailable.</p>
    );
  const words = dept.name.trim().split(/\s+/);
  const initials = (
    words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")
  ).toLocaleUpperCase();
  return (
    <section
      aria-label="Department profile"
      className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 shadow-sm sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-6"
    >
      <div
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-2xl bg-blue-900 text-lg font-semibold text-white shadow-sm sm:row-span-2 sm:size-16 sm:text-xl"
      >
        {initials}
      </div>
      <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
        <h2 className="text-xl font-semibold tracking-tight text-blue-950 [overflow-wrap:anywhere] sm:text-2xl">
          {dept.name}
        </h2>
        <p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]">
          {dept.contactEmail}
        </p>
      </div>
      <span
        className={
          "col-start-2 row-start-1 inline-flex items-center gap-2 justify-self-end rounded-full px-3 py-1 text-xs font-semibold sm:col-start-3 sm:self-start " +
          (dept.active ? statuses.delivered : statuses.cancelled)
        }
      >
        <span
          className={
            "size-2 rounded-full " +
            (dept.active ? "bg-emerald-500" : "bg-slate-400")
          }
        />
        {dept.active ? "Active" : "Inactive"}
      </span>
      <div className="col-span-2 flex flex-wrap items-center gap-2 text-xs text-slate-600 sm:col-start-2">
        Enabled channels
        {dept.allowedChannels?.length
          ? dept.allowedChannels.map((key) => {
              const Icon = channelIcons[key];
              return (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-3 py-1 font-medium text-blue-900"
                >
                  <Icon size={14} />
                  {channels[key]}
                </span>
              );
            })
          : " None"}
      </div>
    </section>
  );
}

const actions = [
  {
    name: "Create template",
    href: "/dashboard/templates/new",
    icon: FilePlus2,
    tone: "bg-violet-100 text-violet-700",
    highlight: highlights.violet,
  },
  {
    name: "Review failures",
    href: failures,
    icon: CircleAlert,
    tone: "bg-red-100 text-red-700",
    highlight: highlights.red,
  },
  {
    name: "View metrics",
    href: "/dashboard/metrics",
    icon: ChartNoAxesCombined,
    tone: "bg-blue-100 text-blue-700",
    highlight: highlights.blue,
  },
];

async function Recent({ id, ready }: Scope) {
  const rows = await load(ready, () => getRecentNotifications(id));
  if (!rows)
    return (
      <p className="p-6 text-slate-600">
        Recent notifications could not be loaded. Refresh to try again.
      </p>
    );
  if (!rows.length)
    return (
      <div className="p-8 text-center text-sm text-slate-600">
        <Inbox className="mx-auto mb-2 text-slate-400" />
        No notifications yet.{" "}
        <Link
          className="font-medium text-blue-800 underline"
          href="/dashboard/notifications"
        >
          Send your first notification
        </Link>
      </div>
    );
  return (
    <ul className="divide-y divide-slate-100">
      {rows.map((row) => (
        <li key={String(row._id)}>
          <Link
            href={"/dashboard/" + row._id}
            prefetch={false}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-4 text-sm hover:bg-slate-50 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_85px_100px_155px]"
          >
            <span className="truncate font-medium text-blue-950">
              {row.renderedSubject?.trim() || "No subject"}
            </span>
            <span className="col-span-2 row-start-3 min-w-0 text-slate-600 xl:col-span-1 xl:row-auto">
              <span className="sr-only">Recipients</span>
              <Recipients
                first={row.firstRecipient}
                count={row.recipientCount}
              />
            </span>
            <span className="row-start-2 text-slate-500 xl:row-auto">
              {channels[row.channel]}
            </span>
            <span
              className={
                "justify-self-end rounded-full px-3 py-1 text-xs font-semibold capitalize xl:justify-self-start " +
                statuses[row.status]
              }
            >
              {row.status}
            </span>
            <time
              className="text-right text-xs text-slate-500"
              dateTime={row.createdAt.toISOString()}
            >
              {dateFormat.format(row.createdAt)}
            </time>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardOverview() {
  const session = await getSession();
  if (!session?.departmentId || !/^[a-f0-9]{24}$/i.test(session.departmentId))
    redirect("/");
  const scope = { id: session.departmentId, ready: dbConnect() };
  return (
    <div className="mx-auto max-w-7xl space-y-5 text-slate-900">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-blue-950">
          Overview
        </h1>
      </header>
      <Suspense fallback={<Skeleton height="h-40" />}>
        <Profile {...scope} />
      </Suspense>
      <h2 className="text-base font-semibold">
        Notification activity{" "}
        <span className="ml-2 text-sm font-normal text-slate-500">
          Last 7 days
        </span>
      </h2>
      <section
        aria-label="Department statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Suspense
          fallback={
            <>
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </>
          }
        >
          <Weekly {...scope} />
        </Suspense>
        <Suspense fallback={<Skeleton />}>
          <Templates {...scope} />
        </Suspense>
      </section>
      <section>
        <h2 className="mb-3 font-semibold">Shortcuts</h2>
        <div className="grid gap-3 lg:grid-cols-3">
          {actions.map(({ name, href, icon: Icon, tone, highlight }) => (
            <Link
              key={href}
              href={href}
              className={
                panel +
                " flex items-center gap-3 px-4 py-3 text-sm font-medium text-blue-900 transition hover:shadow-md " +
                highlight
              }
            >
              <span className={"rounded-lg p-2 " + tone}>
                <Icon size={17} />
              </span>
              {name}
              <ArrowRight className="ml-auto" size={16} />
            </Link>
          ))}
        </div>
      </section>
      <section className={panel + " overflow-hidden"}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold">Recent notifications</h2>
          </div>
          <Link
            href={history}
            className="flex items-center gap-2 text-sm font-medium text-blue-800 hover:underline"
          >
            View all history <ArrowRight size={16} />
          </Link>
        </div>
        <Suspense fallback={<Skeleton height="h-64" />}>
          <Recent {...scope} />
        </Suspense>
      </section>
    </div>
  );
}
