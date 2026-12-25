import Link from "next/link";
import {
  LogIn,
  LogOut,
  ShieldAlert,
  KeyRound,
  MonitorCheck,
  ShieldCheck,
  RefreshCw,
  Clock3,
} from "lucide-react";
import {
  authorize,
  Heading,
  type Props,
  panel,
  date,
  Pager,
  input,
  button,
} from "../shared";
import DepartmentPicker from "../DepartmentPicker";
import { actions, type Action } from "@/db/models/DepartmentActivity";
import {
  activityQuery,
  activityReport,
} from "@/services/departmentActivity.service";
import { directory } from "@/services/adminReport.service";

const icons = {
  login: LogIn,
  logout: LogOut,
  password: KeyRound,
  otp: ShieldCheck,
  device: MonitorCheck,
};
export default async function DepartmentActivity(props: Props) {
  await authorize();
  const parsed = activityQuery.safeParse(await props.searchParams);
  if (!parsed.success)
    return (
      <p role="alert" className={panel}>
        Check the filters and date order.{" "}
        <Link className="underline" href="/admin/audit">
          Reset filters
        </Link>
      </p>
    );
  const f = parsed.data;
  const [list, r] = await Promise.all([directory(), activityReport(f)]);
  const names = new Map(list.map((d) => [d.id, d.name]));
  const cards = [
    ["Sign-ins", r.signIns, LogIn, "bg-emerald-50 text-emerald-700"],
    ["Sign-outs", r.signOuts, LogOut, "bg-blue-50 text-blue-700"],
    ["Failed sign-ins", r.failed, ShieldAlert, "bg-rose-50 text-rose-700"],
    ["Failed OTP checks", r.otp, KeyRound, "bg-amber-50 text-amber-800"],
  ] as const;
  return (
    <>
      <Heading
        title="Department Activity"
        subtitle="Authentication and security events · Casablanca time"
      >
        <form>
          <input type="hidden" name="page" value={f.page} />
          {Object.entries(f)
            .filter(([key]) => key !== "page")
            .map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
          <button className={button + " inline-flex items-center gap-2"}>
            <RefreshCw size={15} />
            Refresh
          </button>
        </form>
      </Heading>
      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-600">
          Today · All departments
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(([label, value, Icon, color]) => (
            <div
              key={label}
              className={panel + " flex items-center justify-between gap-2"}
            >
              <div>
                <dt className="text-sm font-medium text-slate-600">{label}</dt>
                <dd className="mt-1 text-3xl font-semibold tracking-tight text-blue-950">
                  {value}
                </dd>
              </div>
              <span className={"rounded-xl p-3 " + color}>
                <Icon size={21} aria-hidden />
              </span>
            </div>
          ))}
        </dl>
      </section>
      <section className={panel}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Event history</h2>
          <Link
            href="/admin/audit"
            className="text-sm text-blue-800 hover:underline"
          >
            Reset filters
          </Link>
        </div>
        <form
          key={JSON.stringify(f)}
          className="mb-6 flex flex-wrap items-end gap-3"
        >
          <div className="grid min-w-0 flex-auto gap-1 text-xs font-medium text-slate-600">
            Department
            <DepartmentPicker
              list={list}
              selected={f.departmentId}
              className={input}
            />
          </div>
          <label className="grid gap-1 text-xs font-medium text-slate-600">
            Activity
            <select className={input} name="action" defaultValue={f.action}>
              <option value="all">All activities</option>
              {Object.entries(actions).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-600">
            Status
            <select name="outcome" defaultValue={f.outcome} className={input}>
              <option value="all">All statuses</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          {(["from", "to"] as const).map((k) => (
            <label
              key={k}
              className="grid min-w-0 gap-1 text-xs font-medium text-slate-600"
            >
              {k === "from" ? "From" : "Through"}
              <input
                type="date"
                name={k}
                defaultValue={f[k]}
                className={input}
              />
            </label>
          ))}
          <button className={button}>Apply</button>
        </form>
        <div className="hidden grid-cols-[1.2fr_1fr_1fr_6rem] gap-4 rounded-lg bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500 lg:grid">
          {["Department", "Activity", "Date and time", "Status"].map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        <ul className="mb-5 divide-y divide-slate-100">
          {r.items.map((e) => {
            const id = String(e.departmentId);
            const Icon = icons[e.action as Action];
            return (
              <li
                key={String(e._id)}
                className="grid items-center gap-2 py-4 text-sm lg:grid-cols-[1.2fr_1fr_1fr_6rem] lg:gap-4 lg:px-4"
              >
                <Link
                  className="break-words font-semibold text-blue-950 hover:underline"
                  href={"/admin/departments/" + id}
                >
                  {names.get(id) ?? "Unknown department"}
                </Link>
                <span className="flex items-center gap-2">
                  <Icon size={16} className="text-slate-500" />
                  {actions[e.action as Action]}
                </span>
                <time className="text-slate-500" dateTime={e.at.toISOString()}>
                  {date(e.at)}
                </time>
                <span
                  className={
                    "w-fit rounded-full px-3 py-1 text-xs font-semibold " +
                    (e.success
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-rose-50 text-rose-800")
                  }
                >
                  {e.success ? "Success" : "Failed"}
                </span>
              </li>
            );
          })}
        </ul>
        {!r.items.length && (
          <div className="py-10 text-center text-sm text-slate-500">
            <Clock3 className="mx-auto mb-3" size={26} />
            {r.total
              ? "No events on this page."
              : "No department events match this view."}
          </div>
        )}
        <Pager page={f.page} total={r.total} params={f} />
      </section>
    </>
  );
}
