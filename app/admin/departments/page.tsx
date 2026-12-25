import Link from "next/link";
import {
  authorize,
  Heading,
  Invalid,
  type Props,
  table,
  panel,
  input,
  button,
  Pager,
} from "../shared";
import {
  getAllDepartmentsService,
  listing,
} from "@/services/department.service";
import { channels } from "@/lib/notificationHistory";
export default async function Departments(props: Props) {
  await authorize();
  const parsed = listing.safeParse(await props.searchParams);
  if (!parsed.success) return <Invalid />;
  const f = parsed.data;
  const { items, page, total } = await getAllDepartmentsService(f);
  return (
    <>
      <Heading
        title="Departments"
        subtitle="Manage access, channels and credentials."
      >
        <Link className={button} href="/admin/departments/create">
          + New department
        </Link>
      </Heading>
      <form className="flex flex-wrap gap-3">
        <input
          name="q"
          type="search"
          className={input + " flex-1"}
          aria-label="Search name or email"
          defaultValue={f.q}
          placeholder="Search name or email"
          maxLength={100}
        />
        <select
          className={input}
          name="active"
          aria-label="Access"
          defaultValue={f.active}
        >
          <option value="">All departments</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <select
          className={input}
          name="channel"
          aria-label="Channel"
          defaultValue={f.channel}
        >
          <option value="">All channels</option>
          {Object.entries(channels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className={button}>Search</button>
      </form>
      <section className={panel + " overflow-x-auto"}>
        <table className={table}>
          <thead>
            <tr>
              {["Department", "Contact", "Channels", "Access", ""].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={String(d._id)}>
                <td className="font-semibold">{d.name}</td>
                <td>{d.contactEmail}</td>
                <td>{d.allowedChannels.join(" · ")}</td>
                <td>
                  <span
                    className={
                      "rounded-full px-3 py-1 text-xs " +
                      (d.active
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-slate-100 text-slate-600")
                    }
                  >
                    {d.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <Link
                    className="font-medium text-blue-800 hover:underline"
                    href={"/admin/departments/" + d._id}
                  >
                    Manage →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <p className="py-6">No departments found.</p>}
      </section>
      <Pager page={page} total={total} params={f} />
    </>
  );
}
