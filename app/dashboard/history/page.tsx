"use client";
import Recipients from "@/app/dashboard/components/Recipients";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useRef } from "react";
import { Search, RefreshCw, ChevronRight } from "lucide-react";
import {
  channels,
  statuses,
  periods,
  pageSize,
  type HistoryResult,
} from "@/lib/notificationHistory";

const control =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:border-blue-400 focus-visible:outline-blue-600 disabled:opacity-40";
function Loading() {
  return (
    <div role="status" className="space-y-4 p-5">
      <span className="sr-only">Loading history</span>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-9 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </div>
  );
}
export default function HistoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <History />
    </Suspense>
  );
}

function History() {
  const params = useSearchParams();
  const router = useRouter();
  const query = params.toString();
  const [refresh, setRefresh] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [result, setResult] = useState<{
    key: string;
    data?: HistoryResult;
    error?: string;
  }>();
  const key = query + "#" + refresh;
  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/notifications/history?" + query, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (response.status === 401) {
          router.replace("/");
          return;
        }
        const body = await response.json();
        if (!controller.signal.aborted)
          setResult(
            response.ok
              ? { key, data: body }
              : { key, error: body.error || "Could not load history." },
          );
      } catch {
        if (!controller.signal.aborted)
          setResult({
            key,
            error: "Could not load history. Check your connection and refresh.",
          });
      }
    }
    load();
    return () => {
      controller.abort();
      clearTimeout(timer.current);
    };
  }, [query, key, router]);

  const search = useRef<HTMLInputElement>(null);
  const termFromUrl = params.get("q") ?? "";
  useEffect(() => {
    if (search.current && search.current.value.trim() !== termFromUrl)
      search.current.value = termFromUrl;
  }, [termFromUrl]);
  function change(field: string, value: string) {
    clearTimeout(timer.current);
    const next = new URLSearchParams(window.location.search);
    if (field === "reset") {
      window.history.pushState(null, "", "/dashboard/history");
      if (search.current) search.current.value = "";
      return;
    }
    const term = search.current?.value.trim();
    if (term) next.set("q", term);
    else next.delete("q");
    next.delete("page");
    if (field !== "q") {
      if (value) next.set(field, value);
      else next.delete(field);
    }
    const url = "/dashboard/history" + (next.size ? "?" + next : "");
    if (field === "q") window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }
  const pages = data ? Math.ceil(data.total / pageSize) : 0;
  return (
    <section className="mx-auto max-w-7xl space-y-6 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-blue-950">
            Notification history
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Find a notification and review delivery details.
          </p>
        </div>
        <button
          className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-900 px-4 py-2 text-sm font-semibold text-blue-50 shadow-sm transition-colors hover:border-blue-800 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:bg-blue-800"
          disabled={!current}
          onClick={() => setRefresh((n) => n + 1)}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <label className="relative min-w-0 grow basis-60">
            <Search
              size={16}
              className="absolute left-3 top-3 text-slate-400"
            />
            <input
              type="search"
              ref={search}
              maxLength={120}
              aria-label="Search subject or recipient"
              placeholder="Search subject or recipient"
              defaultValue={params.get("q") ?? ""}
              className={control + " w-full pl-9"}
              onChange={() => {
                clearTimeout(timer.current);
                timer.current = setTimeout(() => change("q", ""), 350);
              }}
            />
          </label>
          <select
            className={control}
            aria-label="Channel"
            value={params.get("channel") ?? ""}
            onChange={(e) => change("channel", e.target.value)}
          >
            <option value="">All channels</option>
            {Object.entries(channels).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
          <select
            className={control}
            aria-label="Status"
            value={params.get("status") ?? ""}
            onChange={(e) => change("status", e.target.value)}
          >
            <option value="">All statuses</option>
            {Object.keys(statuses).map((v) => (
              <option key={v} value={v}>
                {v[0].toUpperCase() + v.slice(1)}
              </option>
            ))}
          </select>
          <select
            className={control}
            aria-label="Creation period"
            value={params.get("days") ?? ""}
            onChange={(e) => change("days", e.target.value)}
          >
            <option value="">All dates</option>
            {periods.map((v) => (
              <option key={v} value={v}>
                Last {v} days
              </option>
            ))}
          </select>
          <button
            className="text-sm font-medium text-blue-700 hover:underline"
            onClick={() => change("reset", "")}
          >
            Reset filters
          </button>
        </div>
        {!current ? (
          <Loading />
        ) : current.error ? (
          <p role="alert" className="p-8 text-red-700">
            {current.error}
          </p>
        ) : !data?.items.length ? (
          <p role="status" className="p-12 text-center text-slate-500">
            {query
              ? "No results. Try another search or reset the filters."
              : "No notifications yet."}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {[
                      "Subject",
                      "Channel",
                      "Recipients",
                      "Status",
                      "Created",
                    ].map((h) => (
                      <th key={h} className="px-5 py-4 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((item) => (
                    <tr
                      key={item._id}
                      className="relative text-slate-600 hover:bg-blue-50/60 focus-within:bg-blue-50"
                    >
                      <td className="max-w-72 truncate px-5 py-4">
                        <Link
                          prefetch={false}
                          href={"/dashboard/" + item._id}
                          className="font-medium text-blue-900 after:absolute after:inset-0"
                        >
                          {item.renderedSubject || "No subject"}
                        </Link>
                      </td>
                      <td className="px-5">{channels[item.channel]}</td>
                      <td className="min-w-52 max-w-72 px-5 py-3">
                        <Recipients
                          first={item.firstRecipient}
                          count={item.recipientCount}
                        />
                      </td>
                      <td className="px-5">
                        <span
                          className={
                            "rounded-full px-3 py-1 text-xs font-semibold capitalize " +
                            statuses[item.status]
                          }
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5">
                        <div className="flex items-center justify-between gap-3">
                          <time dateTime={item.createdAt}>
                            {new Date(item.createdAt).toLocaleString(
                              undefined,
                              { dateStyle: "medium", timeStyle: "short" },
                            )}
                          </time>
                          <ChevronRight size={16} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 text-sm text-slate-600">
              <span aria-live="polite">
                Showing {(data.page - 1) * pageSize + 1} to{" "}
                {(data.page - 1) * pageSize + data.items.length} of {data.total}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  className={control}
                  disabled={data.page <= 1}
                  onClick={() => change("page", String(data.page - 1))}
                >
                  Previous
                </button>
                Page {data.page} of {pages}
                <button
                  className={control}
                  disabled={data.page >= pages}
                  onClick={() => change("page", String(data.page + 1))}
                >
                  Next
                </button>
              </div>
            </footer>
          </>
        )}
      </div>
    </section>
  );
}
