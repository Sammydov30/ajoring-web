"use client";

// Authenticated app chrome: a fixed sidebar (collapsing to an off-canvas drawer
// on small screens) and a sticky top navbar with the section title, a theme
// toggle and the signed-in user. Also guards its children - while auth resolves
// it shows a loader, and with no user it redirects to /login.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  Wallet,
  Landmark,
  Receipt,
  Banknote,
  CreditCard,
  UserRound,
  FileText,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { notificationsApi } from "@/lib/api";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PageLoader } from "@/components/ui";

interface NavItem {
  href: "/dashboard" | "/accounts" | "/loans" | "/transactions" | "/withdrawals" | "/funding" | "/profile" | "/documents" | "/settings";
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/accounts", label: "Accounts", icon: Wallet },
  { href: "/loans", label: "Loans", icon: Landmark },
  { href: "/transactions", label: "Transactions", icon: Receipt },
  { href: "/withdrawals", label: "Withdrawals", icon: Banknote },
  { href: "/funding", label: "Add money", icon: CreditCard },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

function initials(email: string): string {
  return email.slice(0, 2).toUpperCase();
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "relative flex items-center gap-3 rounded-xl bg-brand-500/10 px-3 py-2.5 text-sm font-semibold text-brand-700 dark:text-brand-200"
                : "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            }
          >
            {active && (
              <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />
            )}
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserCard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/60 p-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
        {initials(email)}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs font-medium text-muted" title={email}>
        {email}
      </span>
      <button
        type="button"
        onClick={onSignOut}
        aria-label="Sign out"
        className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-red-600 dark:hover:text-red-400"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

// Bell with a live unread badge. Polls the unread count and refreshes whenever
// the route changes (e.g. after visiting /notifications and marking read).
function NotificationBell({ pathname }: { pathname: string }) {
  const { authFetch } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const { unread } = await authFetch((t) => notificationsApi.unreadCount(t));
        if (active) setUnread(unread);
      } catch {
        /* silent - the badge is non-critical chrome */
      }
    };
    void refresh();
    const id = window.setInterval(() => void refresh(), 30_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [authFetch, pathname]);

  return (
    <Link
      href="/notifications"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative rounded-xl border border-border bg-surface p-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
    >
      <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <PageLoader />;

  const section = NAV.find((n) => n.href === pathname)?.label ?? "AjoRing";
  const signOut = () => void logout().then(() => router.replace("/login"));

  return (
    <div className="min-h-screen bg-bg">
      {/* Desktop sidebar */}
      <aside className="theme-transition fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Link href="/dashboard" aria-label="AjoRing home">
            <BrandMark />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <NavLinks pathname={pathname} />
        </div>
        <div className="border-t border-border p-3">
          <UserCard email={user.email} onSignOut={signOut} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[82%] flex-col border-r border-border bg-surface shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <BrandMark />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <NavLinks pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            </div>
            <div className="border-t border-border p-3">
              <UserCard email={user.email} onSignOut={signOut} />
            </div>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="lg:pl-64">
        <header className="theme-transition sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-bg/80 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl border border-border bg-surface p-2.5 text-muted hover:bg-surface-2 hover:text-fg lg:hidden"
          >
            <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <h1 className="text-base font-bold text-fg">{section}</h1>
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell pathname={pathname} />
            <ThemeToggle />
            <Link
              href="/profile"
              aria-label="Your profile"
              title={user.email}
              aria-current={pathname === "/profile" ? "page" : undefined}
              className="ml-1 hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white ring-offset-2 ring-offset-bg transition-shadow hover:ring-2 hover:ring-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:flex"
            >
              {initials(user.email)}
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
