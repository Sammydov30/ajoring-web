"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { Alert, Badge, Button, Card, Spinner } from "@/components/ui";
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

function DashboardBody() {
  const { user } = useAuth();
  const { profile, loaded, error } = useMemberProfile();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome{profile ? `, ${profile.firstName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-slate-500">Here&apos;s the status of your cooperative account.</p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {!loaded ? (
        <div className="flex justify-center py-12">
          <Spinner className="h-7 w-7 text-brand-700" />
        </div>
      ) : (
        <>
          <KycCallout profile={profile} />

          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Member no.</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{profile?.memberNo ?? "—"}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Account</p>
              <p className="mt-2">
                <Badge value={user?.status ?? "—"} />
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">KYC status</p>
              <p className="mt-2">{profile ? <Badge value={profile.kycStatus} /> : <span className="text-slate-400">Not started</span>}</p>
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">Next steps</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/profile">
                <Button variant={profile ? "secondary" : "primary"}>
                  {profile ? "Edit profile" : "Set up profile"}
                </Button>
              </Link>
              <Link href="/documents">
                <Button variant="secondary">Manage documents</Button>
              </Link>
              <Link href="/settings">
                <Button variant="ghost">Change password</Button>
              </Link>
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
