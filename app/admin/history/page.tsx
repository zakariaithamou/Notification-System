import {
  filters,
  Heading,
  Filters,
  Invalid,
  type Props,
  table,
  panel,
  date,
  Pager,
} from "../shared";
import { states } from "@/lib/adminReport";
import { directory, history } from "@/services/adminReport.service";
export default async function History(props: Props) {
  const f = await filters(props);
  if (!f) return <Invalid />;
  const [list, { items, total }] = await Promise.all([directory(), history(f)]);
  const names = new Map(list.map((d) => [d.id, d.name]));
  return (
    <>
      <Heading
        title="History"
        subtitle="Notifications by creation date · Casablanca time"
      />
      <Filters f={f} list={list} history />
      <div className={panel + " overflow-x-auto"}>
        <table className={table}>
          <thead>
            <tr>
              {[
                "Created",
                "Department",
                "Channel",
                "Recipients",
                "Status",
                "Scheduled for",
              ].map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((n) => (
              <tr key={String(n._id)}>
                <td>{date(n.createdAt)}</td>
                <td>{names.get(String(n.departmentId)) || "Unknown"}</td>
                <td>{n.channel}</td>
                <td>{n.count}</td>
                <td>
                  <span
                    className={
                      "rounded-full px-3 py-1 text-xs font-medium " +
                      states[n.status]
                    }
                  >
                    {n.status}
                  </span>
                </td>
                <td>{n.scheduledAt ? date(n.scheduledAt) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <p className="py-6">No matching notifications.</p>}
      </div>
      <Pager page={f.page} total={total} params={f} />
    </>
  );
}
