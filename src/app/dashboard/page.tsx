"use client";

import Link from "next/link";
import { Hash, ShieldCheck, BadgeCheck, UserRound, FileText, KeyRound, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { Alert, Badge, Card, Spinner, StatTile } from "@/components/ui";
import type { MemberResponse } from "@/lib/api";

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
    return <Alert tone="success">Your KYC is approved — your account is fully active.</Alert>;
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
  { href: "/profile" as const, icon: UserRound, label: "Edit profile", desc: "Keep your details current" },
  { href: "/documents" as const, icon: FileText, label: "Manage documents", desc: "Upload your KYC files" },
  { href: "/settings" as const, icon: KeyRound, label: "Change password", desc: "Secure your account" },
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

          <div className="grid gap-4 sm:grid-cols-3">
            <StatTile icon={Hash} label="Member no." tone="brand">
              <span className="tabular">{profile?.memberNo ?? "—"}</span>
            </StatTile>
            <StatTile icon={ShieldCheck} label="Account" tone="emerald">
              <Badge value={user?.status ?? "—"} />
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
