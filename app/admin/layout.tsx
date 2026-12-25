"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Database,
  ExternalLink,
  Network,
  Send,
  Home,
  Building2,
  History,
  ChartNoAxesCombined,
  Activity,
  ScrollText,
  LogOut,
  Mail,
} from "lucide-react";
import { useState } from "react";
const links = [
  ["Overview", "/admin", Home],
  ["Departments", "/admin/departments", Building2],
  ["History", "/admin/history", History],
  ["Metrics", "/admin/metrics", ChartNoAxesCombined],
  ["System health", "/admin/health", Activity],
  ["Department Activity", "/admin/audit", ScrollText],
] as const;

const platforms = [
  ["Resend", "https://resend.com/emails", Send],
  ["MongoDB Atlas", "https://cloud.mongodb.com/", Database],
  ["RabbitMQ", "http://localhost:15672/", Network],
] as const;

export default function Layout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [failed, setFailed] = useState(false);
  if (path === "/admin/login") return children;
  async function logout() {
    try {
      const res = await fetch("/api/admin/logout", { method: "POST" });
      if (res.ok) {
        location.replace("/admin/login");
        return;
      }
    } catch {}
    setFailed(true);
  }
  return (
    <div className="flex h-dvh bg-gray-100 text-slate-900">
      <aside className="flex w-16 shrink-0 flex-col gap-6 overflow-y-auto border-r border-zinc-200 bg-[#fafafa] px-2 py-6 text-zinc-800 sm:w-64 sm:px-4">
        <div className="flex items-center justify-center gap-3 px-3 text-zinc-900 sm:justify-start">
          <Mail />
          <div className="hidden sm:block">
            <strong>System Notification</strong>
            <p className="text-xs text-zinc-600">Administration</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          {links.map(([label, href, Icon]) => (
            <Link
              key={href}
              href={href}
              title={label}
              aria-label={label}
              aria-current={
                path === href ||
                (href != "/admin" && path.startsWith(href + "/"))
                  ? "page"
                  : undefined
              }
              className="flex items-center justify-center gap-3 rounded-lg p-3 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-zinc-600 aria-[current=page]:bg-[#eaeaeb] aria-[current=page]:text-zinc-950 sm:justify-start"
            >
              <Icon size={19} className="text-zinc-600" />
              <span className="hidden sm:block">{label}</span>
            </Link>
          ))}
          <div className="mt-5 space-y-1 border-t border-zinc-200 pt-4">
            <h2 className="hidden px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-zinc-600 sm:block">
              Platforms
            </h2>
            {platforms.map(([label, href, Icon]) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={label + " (opens in a new tab)"}
                aria-label={label + " (opens in a new tab)"}
                className="flex items-center justify-center gap-3 rounded-lg p-3 text-sm font-medium hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-zinc-600 sm:justify-start"
              >
                <Icon size={19} className="text-zinc-600" aria-hidden="true" />
                <span className="hidden sm:block">{label}</span>
                <ExternalLink
                  size={14}
                  aria-hidden="true"
                  className="ml-auto hidden text-zinc-600 sm:block"
                />
              </a>
            ))}
          </div>
        </nav>
        {failed && (
          <p role="alert" className="text-xs text-red-700">
            Logout failed
          </p>
        )}
        <button
          onClick={logout}
          aria-label="Log out"
          className="flex items-center gap-3 rounded-lg p-3 text-sm hover:bg-zinc-100"
        >
          <LogOut size={19} className="text-zinc-600" />
          <span className="hidden sm:block">Log out</span>
        </button>
      </aside>
      <main className="min-w-0 flex-1 overflow-auto p-3 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">{children}</div>
      </main>
    </div>
  );
}
