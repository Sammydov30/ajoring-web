"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, ArrowDownLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, Select, Spinner } from "@/components/ui";
import {
  accountsApi,
  fundingApi,
  type AccountResponse,
  type FundingResponse,
  type SettingFlags,
} from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { accountNo as fmtNo, dateTime, naira } from "@/lib/format";

const FUNDABLE = new Set(["SAVINGS", "SHARES"]);

function FundingBody() {
  const { authFetch } = useAuth();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [flags, setFlags] = useState<SettingFlags | null>(null);
  const [history, setHistory] = useState<FundingResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [accts, f, h] = await Promise.all([
      authFetch((t) => accountsApi.list(t)),
      authFetch((t) => fundingApi.flags(t)),
      authFetch((t) => fundingApi.listMine(t)),
    ]);
    setAccounts(accts.content);
    setFlags(f);
    setHistory(h.content);
    setError(null);
  }, [authFetch]);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const [accts, f, h] = await Promise.all([
          authFetch((t) => accountsApi.list(t)),
          authFetch((t) => fundingApi.flags(t)),
          authFetch((t) => fundingApi.listMine(t)),
        ]);
        if (active) {
          setAccounts(accts.content);
          setFlags(f);
          setHistory(h.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load funding.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const fundable = accounts.filter((a) => FUNDABLE.has(a.type) && a.status === "ACTIVE");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-fg">Add money</h2>
        <p className="mt-1 text-sm text-muted">Top up your account securely through our payment partner.</p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {!profileLoaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : !profile ? (
        <ProfileNotice action="fund your account" />
      ) : !kycApproved ? (
        <Alert tone="info">Your KYC must be approved before you can fund your account.</Alert>
      ) : !loaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : (
        <>
          {!flags?.fundingEnabled ? (
            <Alert tone="info">Online funding is currently unavailable. Please check back later.</Alert>
          ) : fundable.length === 0 ? (
            <Alert tone="info">
              Open a savings account on the{" "}
              <a href="/accounts" className="font-semibold underline">
                Accounts
              </a>{" "}
              page first.
            </Alert>
          ) : (
            <FundForm accounts={fundable} />
          )}

          <FundingHistory history={history} onRefresh={load} />
        </>
      )}
    </div>
  );
}

function FundForm({ accounts }: { accounts: AccountResponse[] }) {
  const { authFetch } = useAuth();
  const [accountId, setAccountId] = useState<string>(accounts[0].publicId);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const init = await authFetch((t) => fundingApi.initialize(t, accountId, Number(amount)));
      // Hand off to the gateway's hosted checkout.
      window.location.href = init.authorizationUrl;
    } catch (err) {
      setError(toFormError(err).message);
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2">
        <IconChip icon={CreditCard} tone="brand" className="h-9 w-9" />
        <h3 className="text-base font-bold text-fg">Fund your account</h3>
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="To account" htmlFor="fund-acct">
          <Select id="fund-acct" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.map((a) => (
              <option key={a.id} value={a.publicId}>
                {a.type.charAt(0) + a.type.slice(1).toLowerCase()} · {fmtNo(a.accountNo)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Amount (₦)" htmlFor="fund-amt" hint="Minimum ₦100">
          <Input
            id="fund-amt"
            type="number"
            min="100"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" loading={busy}>
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Continue to payment
          </Button>
        </div>
      </form>
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </Card>
  );
}

function FundingHistory({ history, onRefresh }: { history: FundingResponse[]; onRefresh: () => Promise<void> }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <IconChip icon={ArrowDownLeft} tone="slate" className="h-9 w-9" />
          <h3 className="text-base font-bold text-fg">Funding history</h3>
        </div>
        <Button variant="ghost" onClick={() => void onRefresh()}>
          Refresh
        </Button>
      </div>
      {history.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">No funding yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {history.map((f) => (
            <li key={f.id} className="flex items-center gap-3 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-fg">{naira(f.amount)}</p>
                <p className="tabular text-xs text-muted">
                  {dateTime(f.createdAt)} · {f.gateway.charAt(0) + f.gateway.slice(1).toLowerCase()} · {f.reference}
                </p>
              </div>
              <Badge value={f.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function FundingPage() {
  return (
    <AppShell>
      <FundingBody />
    </AppShell>
  );
}
