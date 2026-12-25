"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  History,
  Home,
  FileText,
  ChartNoAxesCombined,
  LogOut,
  Send,
} from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout failed", err);
    } finally {
      router.push("/");
    }
  };

  const navLinks = [
    { name: "Overview", href: "/dashboard", icon: Home },
    { name: "Templates", href: "/dashboard/templates", icon: FileText },
    { name: "History", href: "/dashboard/history", icon: History },
    { name: "Scheduled", href: "/dashboard/scheduled", icon: CalendarClock },
    { name: "Metrics", href: "/dashboard/metrics", icon: ChartNoAxesCombined },
  ];
  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-16 shrink-0 sm:w-64 bg-slate-900 text-white flex flex-col">
        <div className="mt-4 hidden sm:flex mx-7 px-2 py-2 bg-slate-900 shadow-md shadow-white/20 border-3 border-slate-600  rounded-lg items-center space-x-2 text-base text-slate-300">
          {/* Email Icon */}
          <svg
            className="w-4 h-4 text-indigo-400 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            ></path>
          </svg>

          {/* Title Text */}
          <span className="font-semibold text-indigo-400">
            System Notification
          </span>
        </div>
        <Link
          href="/dashboard/notifications"
          aria-label="Send notification"
          title="Send notification"
          aria-current={
            pathname === "/dashboard/notifications" ? "page" : undefined
          }
          className="mx-2 mt-5 flex items-center justify-center gap-2 rounded-lg bg-white py-3 font-semibold text-blue-900 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 aria-[current=page]:bg-blue-100 sm:mx-4"
        >
          <Send size={18} aria-hidden="true" />
          <span className="hidden sm:inline">Send notification</span>
        </Link>
        <nav className="flex-1 px-2 sm:px-4 space-y-2 mt-4">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                href={link.href}
                aria-label={link.name}
                title={link.name}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 justify-center sm:justify-start sm:px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="hidden sm:inline">{link.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-2 sm:p-4 border-t border-slate-800">
          <button
            aria-label="Log out"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 sm:px-4 py-2 text-sm text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 overflow-y-auto p-3 sm:p-8">
        {children}
      </main>
    </div>
  );
}
