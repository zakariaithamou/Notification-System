import { button } from "./buttons";
import DepartmentPicker from "./DepartmentPicker";
import { getAdminSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import { channels, periods, pageSize } from "@/lib/notificationHistory";
import { query, states, zone, type Filter } from "@/lib/adminReport";
export type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export async function authorize() {
  if (!(await getAdminSession())) redirect("/admin/login");
}
export async function filters(props: Props) {
  await authorize();
  const result = query.safeParse(await props.searchParams);
  return result.success ? result.data : null;
}
export function Invalid() {
  return (
    <p role="alert">
      Invalid filters.{" "}
      <Link className="underline" href="/admin">
        Return to overview
      </Link>
    </p>
  );
}
export const panel =
  "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6";
export const input =
  "max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
export { button };
export const table =
  "w-full whitespace-nowrap text-left text-sm [&_th]:font-medium [&_th]:text-slate-500 [&_tr]:border-b [&_tr]:border-slate-100 [&_td]:py-4 [&_th]:pb-3 [&_td]:pr-6 [&_th]:pr-6";
export function date(d: Date) {
  return d.toLocaleString("en-GB", {
    timeZone: zone,
    dateStyle: "medium",
    timeStyle: "short",
  });
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}
export function Cards({
  entries,
}: {
  entries: Record<string, number | string>;
}) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Object.entries(entries).map(([label, value]) => (
        <div className={panel} key={label}>
          <dt className="text-sm font-medium text-slate-500">{label}</dt>
          <dd className="mt-2 text-3xl font-semibold tracking-tight text-blue-950">
            {value.toLocaleString("en-GB")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function Pager({
  page,
  total,
  params,
}: {
  page: number;
  total: number;
  params: object;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav className="flex flex-wrap items-center gap-4 text-sm text-blue-900">
      <span className="mr-auto text-slate-600">
        {total} results · Page {page} of {pages}
      </span>
      {page > 1 && (
        <Link href={{ query: { ...params, page: Math.min(page - 1, pages) } }}>
          Previous
        </Link>
      )}
      {page < pages && (
        <Link href={{ query: { ...params, page: page + 1 } }}>Next</Link>
      )}
    </nav>
  );
}
export function Filters({
  f,
  list,
  history = false,
}: {
  f: Filter;
  list?: { id: string; name: string }[];
  history?: boolean;
}) {
  return (
    <form key={JSON.stringify(f)} className="flex flex-wrap gap-2">
      {list && (
        <>
          <DepartmentPicker
            className={input}
            list={list}
            selected={f.departmentId}
          />
          <select
            aria-label="Channel"
            className={input}
            name="channel"
            defaultValue={f.channel}
          >
            <option value="all">All channels</option>
            {Object.entries(channels).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </>
      )}
      {history && (
        <select
          aria-label="Status"
          className={input}
          name="status"
          defaultValue={f.status}
        >
          <option value="all">All statuses</option>
          {Object.keys(states).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      )}
      <select
        aria-label="Period"
        className={input}
        name="days"
        defaultValue={f.days}
      >
        {periods.map((n) => (
          <option key={n} value={n}>
            Last {n} days
          </option>
        ))}
      </select>
      <button className={button}>Apply</button>
    </form>
  );
}
