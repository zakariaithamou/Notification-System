import ScheduleActions from "./ScheduleActions";
import { channels } from "@/lib/notificationHistory";
import LocalTime from "./LocalTime";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import dbConnect from "@/lib/dbConnect";
import { getScheduledNotifications } from "@/services/notification.service";

export default async function ScheduledPage() {
  const session = await getSession();
  if (!session?.departmentId) redirect("/");
  await dbConnect();
  const items = await getScheduledNotifications(session.departmentId);
  return (
    <section className="mx-auto max-w-7xl space-y-6 text-slate-900">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-blue-950">
          Scheduled notifications
        </h1>
        <p className="mt-1 text-sm text-slate-600">Upcoming messages</p>
      </header>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
            <span className="rounded-2xl bg-violet-50 p-4 text-violet-700">
              <CalendarClock size={30} />
            </span>
            <h2 className="font-semibold text-blue-950">
              No scheduled notifications
            </h2>
            <p className="text-sm text-slate-500">
              Messages scheduled for later will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl">
            <div
              aria-hidden="true"
              className="hidden grid-cols-[1fr_1.3fr_0.65fr_1fr_1fr_13rem] gap-4 bg-slate-50 px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 xl:grid"
            >
              <span>Subject</span>
              <span>Recipients</span>
              <span>Channel</span>
              <span>Created at</span>
              <span>Scheduled for</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className="divide-y divide-slate-100">
              {items.map((item) => (
                <li
                  key={String(item._id) + item.scheduledAt.toISOString()}
                  className="grid items-center gap-4 p-5 xl:grid-cols-[1fr_1.3fr_0.65fr_1fr_1fr_13rem]"
                >
                  <Link
                    href={"/dashboard/" + item._id}
                    className="grid min-w-0 gap-3 text-sm hover:text-violet-800 xl:col-span-5 xl:grid-cols-subgrid xl:items-center xl:gap-4"
                  >
                    <span className="font-semibold text-blue-950 [overflow-wrap:anywhere]">
                      {item.renderedSubject || "No subject"}
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="text-slate-500 xl:sr-only">
                        Recipients
                      </span>
                      <span className="truncate" title={item.firstRecipient}>
                        {item.firstRecipient || "No recipient"}
                      </span>
                      {item.recipientCount > 1 && (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                          +{item.recipientCount - 1}
                          <span className="sr-only">
                            {" "}
                            additional recipients
                          </span>
                        </span>
                      )}
                    </span>
                    <span>
                      <span className="mr-2 text-slate-500 xl:sr-only">
                        Channel
                      </span>
                      <span className="inline-block rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">
                        {channels[item.channel]}
                      </span>
                    </span>
                    <span className="text-slate-600">
                      <span className="block text-xs text-slate-500 xl:sr-only">
                        Created at
                      </span>
                      <LocalTime iso={item.createdAt.toISOString()} />
                    </span>
                    <span className="font-medium text-violet-800">
                      <span className="block text-xs text-slate-500 xl:sr-only">
                        Scheduled for
                      </span>
                      <LocalTime iso={item.scheduledAt.toISOString()} />
                    </span>
                  </Link>
                  <ScheduleActions
                    id={String(item._id)}
                    iso={item.scheduledAt.toISOString()}
                    subject={item.renderedSubject || "No subject"}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
