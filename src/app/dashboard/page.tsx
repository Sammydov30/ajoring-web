"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Hash, ShieldCheck, BadgeCheck, Wallet, Landmark, FileText, Receipt, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { TransactionList } from "@/components/TransactionList";
import { Alert, Badge, Card, Spinner, StatTile } from "@/components/ui";
import { accountsApi, loansApi, type MemberResponse, type TransactionLine } from "@/lib/api";
import { naira } from "@/lib/format";

function BalanceCard({ profile }: { profile: MemberResponse | null }) {
  const { authFetch } = useAuth();
  const [savings, setSavings] = useState<number | null>(null);
  const [outstanding, setOutstanding] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const [accts, loans] = await Promise.all([
          authFetch((t) => accountsApi.list(t)),
          authFetch((t) => loansApi.listMine(t, 0, 100)),
        ]);
        if (!active) return;
        // Savings + shares are the member's own money; the loan account is the bank's.
        const own = accts.content
          .filter((a) => a.type !== "LOAN")
          .reduce((sum, a) => sum + a.balance, 0);
        const owed = loans.content
          .filter((l) => l.status === "DISBURSED")
          .reduce((sum, l) => sum + l.totalOutstanding, 0);
        setSavings(own);
        setOutstanding(owed);
      } catch {
        // Hero widget stays quiet on error; the Accounts page surfaces it.
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  if (!profile) return null;

  return (
    <Card className="overflow-hidden border-0 bg-gradient-to-br from-brand-600 to-brand-700 p-6 text-white shadow-lg shadow-brand-600/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-white/80">Total balance</p>
          {!loaded ? (
            <div className="mt-2 h-9 w-40 animate-pulse rounded-lg bg-white/20" />
          ) : (
            <p className="tabular mt-1 text-3xl font-extrabold tracking-tight">{naira(savings ?? 0)}</p>
          )}
          <p className="mt-1 text-xs text-white/70">Savings &amp; shares across your accounts</p>
        </div>
        <Link
          href="/accounts"
          className="shrink-0 cursor-pointer rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/25"
        >
          Accounts
        </Link>
      </div>
      {loaded && outstanding > 0 && (
        <div className="mt-5 flex items-center justify-between border-t border-white/20 pt-4">
          <span className="flex items-center gap-2 text-sm font-medium text-white/85">
            <Landmark className="h-4 w-4" aria-hidden="true" />
            Outstanding loan
          </span>
          <Link href="/loans" className="tabular cursor-pointer text-lg font-bold text-white hover:underline">
            {naira(outstanding)}
          </Link>
        </div>
      )}
    </Card>
  );
}

function RecentActivity({ profile }: { profile: MemberResponse | null }) {
  const { authFetch } = useAuth();
  const [lines, setLines] = useState<TransactionLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const res = await authFetch((t) => accountsApi.transactions(t, 0, 5));
        if (active) setLines(res.content);
      } catch {
        // A dashboard widget stays quiet on error; the Transactions page surfaces it.
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  if (!profile || !loaded || lines.length === 0) return null;

  return (
    <Card className="px-5 py-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-bold text-fg">
          <Receipt className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" />
          Recent activity
        </h3>
        <Link href="/transactions" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">
          View all
        </Link>
      </div>
      <div className="mt-1">
        <TransactionList lines={lines} />
      </div>
    </Card>
  );
}

function KycCallout({ profile }: { profile: MemberResponse | null }) {
  if (!profile) {
    return (
      <Alert tone="info">
        You haven&apos;t set up your member profile yet. Complete it to begin KYC verification.{" "}
        <Link href="/profile" className="font-semibold underline">
          Set up profile
        </Link>
      </Alert>
    );
  }
  if (profile.kycStatus === "APPROVED") {
    return <Alert tone="success">Your KYC is approved - your account is fully active.</Alert>;
  }
  if (profile.kycStatus === "REJECTED") {
    return (
      <Alert tone="error">
        Your KYC was rejected{profile.rejectionReason ? `: ${profile.rejectionReason}` : ""}. Update
        your{" "}
        <Link href="/profile" className="font-semibold underline">
          profile
        </Link>{" "}
        and{" "}
        <Link href="/documents" className="font-semibold underline">
          documents
        </Link>
        , then it will be reviewed again.
      </Alert>
    );
  }
  return (
    <Alert tone="info">
      Your KYC is pending review. Make sure your{" "}
      <Link href="/documents" className="font-semibold underline">
        documents
      </Link>{" "}
      are uploaded.
    </Alert>
  );
}

const ACTIONS = [
  { href: "/accounts" as const, icon: Wallet, label: "Accounts & transfers", desc: "View balances, send money" },
  { href: "/loans" as const, icon: Landmark, label: "Loans", desc: "Apply and track repayments" },
  { href: "/documents" as const, icon: FileText, label: "Manage documents", desc: "Upload your KYC files" },
];

function DashboardBody() {
  const { user } = useAuth();
  const { profile, loaded, error } = useMemberProfile();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-fg">
          Welcome{profile ? `, ${profile.firstName}` : ""}
        </h2>
        <p className="mt-1 text-sm text-muted">Here&apos;s the status of your cooperative account.</p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {!loaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : (
        <>
          <KycCallout profile={profile} />

          <BalanceCard profile={profile} />

          <div className="grid gap-4 sm:grid-cols-3">
            <StatTile icon={Hash} label="Member no." tone="brand">
              <span className="tabular">{profile?.memberNo ?? "-"}</span>
            </StatTile>
            <StatTile icon={ShieldCheck} label="Account" tone="emerald">
              <Badge value={user?.status ?? "-"} />
            </StatTile>
            <StatTile
              icon={BadgeCheck}
              label="KYC status"
              tone={profile?.kycStatus === "APPROVED" ? "emerald" : "amber"}
            >
              {profile ? <Badge value={profile.kycStatus} /> : <span className="text-muted">Not started</span>}
            </StatTile>
          </div>

          <Card className="p-6">
            <h3 className="text-base font-bold text-fg">Next steps</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {ACTIONS.map(({ href, icon: Icon, label, desc }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-start gap-3 rounded-xl border border-border bg-surface-2/50 p-4 transition-colors hover:border-brand-500/40 hover:bg-brand-500/[0.06]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-600 dark:text-brand-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-sm font-semibold text-fg">
                      {label}
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">{desc}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Card>

          <RecentActivity profile={profile} />
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardBody />
    </AppShell>
  );
}
