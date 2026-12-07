"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading) {
    return <main className="flex flex-1 items-center justify-center p-8 text-gray-500">Loading…</main>;
  }
  if (!user) return null;

  async function onLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <button
          onClick={onLogout}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium transition hover:bg-gray-50"
        >
          Sign out
        </button>
      </header>

      <section className="mt-8 rounded-xl border border-gray-200 p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-400">Your account</h2>
        <dl className="mt-4 grid grid-cols-3 gap-y-3 text-sm">
          <Row label="Email" value={user.email} />
          <Row label="Phone" value={user.phone ?? "—"} />
          <Row label="Status" value={user.status} />
          <Row label="Roles" value={user.roles.join(", ")} />
          <Row label="Member since" value={new Date(user.createdAt).toLocaleString()} />
          <Row label="User ID" value={String(user.id)} />
        </dl>
      </section>

      <p className="mt-6 text-sm text-gray-400">
        Signed in against the AjoRing API. Accounts, transfers and loans will appear here as those
        modules are built.
      </p>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="col-span-1 text-gray-500">{label}</dt>
      <dd className="col-span-2 font-medium">{value}</dd>
    </>
  );
}
