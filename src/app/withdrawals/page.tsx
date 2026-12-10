"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Banknote, ArrowUpRight, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, Select, Spinner } from "@/components/ui";
import {
  accountsApi,
  withdrawalsApi,
  type AccountResponse,
  type WithdrawalResponse,
} from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { accountNo as fmtNo, dateTime, naira } from "@/lib/format";

// Only cash-bearing member accounts can be withdrawn from (mirrors the backend).
const WITHDRAWABLE = new Set(["SAVINGS", "SHARES"]);

function WithdrawalsBody() {
  const { authFetch } = useAuth();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [requests, setRequests] = useState<WithdrawalResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [accts, reqs] = await Promise.all([
      authFetch((t) => accountsApi.list(t)),
      authFetch((t) => withdrawalsApi.listMine(t)),
    ]);
    setAccounts(accts.content);
    setRequests(reqs.content);
    setError(null);
  }, [authFetch]);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const [accts, reqs] = await Promise.all([
          authFetch((t) => accountsApi.list(t)),
          authFetch((t) => withdrawalsApi.listMine(t)),
        ]);
        if (active) {
          setAccounts(accts.content);
          setRequests(reqs.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your withdrawals.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const withdrawable = accounts.filter((a) => WITHDRAWABLE.has(a.type) && a.status === "ACTIVE");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-fg">Withdrawals</h2>
        <p className="mt-1 text-sm text-muted">
          Request a withdrawal from your account. Depending on your co-op&apos;s policy it may be paid
          straight away or reviewed by staff first.
        </p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {!profileLoaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : !profile ? (
        <ProfileNotice action="request a withdrawal" />
      ) : !kycApproved ? (
        <Alert tone="info">
          Your KYC must be approved before you can transact. Check your{" "}
          <a href="/dashboard" className="font-semibold underline">
            dashboard
          </a>{" "}
          for status.
        </Alert>
      ) : !loaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : (
        <>
          {withdrawable.length === 0 ? (
            <Alert tone="info">
              You have no account to withdraw from yet. Open a savings account on the{" "}
              <a href="/accounts" className="font-semibold underline">
                Accounts
              </a>{" "}
              page first.
            </Alert>
          ) : (
            <RequestForm accounts={withdrawable} onDone={load} />
          )}

          <RequestList requests={requests} onCancel={load} />
        </>
      )}
    </div>
  );
}

function RequestForm({
  accounts,
  onDone,
}: {
  accounts: AccountResponse[];
  onDone: () => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const [accountId, setAccountId] = useState<string>(accounts[0].publicId);
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const idemRef = useRef<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    if (!idemRef.current) idemRef.current = crypto.randomUUID();
    try {
      const r = await authFetch((t) =>
        withdrawalsApi.request(
          t,
          { accountPublicId: accountId, amount: Number(amount), narration: narration.trim() || null },
          idemRef.current as string,
        ),
      );
      idemRef.current = null;
      setAmount("");
      setNarration("");
      setOk(
        r.status === "APPROVED"
          ? `Withdrawal of ${naira(r.amount)} paid. Reference ${r.transferReference}.`
          : `Request ${r.requestNo} for ${naira(r.amount)} submitted and awaiting approval.`,
      );
      await onDone();
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2">
        <IconChip icon={Banknote} tone="brand" className="h-9 w-9" />
        <h3 className="text-base font-bold text-fg">Request a withdrawal</h3>
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="From account" htmlFor="wd-acct">
          <Select
            id="wd-acct"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.publicId}>
                {a.type.charAt(0) + a.type.slice(1).toLowerCase()} · {fmtNo(a.accountNo)} ({naira(a.balance)})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Amount (₦)" htmlFor="wd-amt">
          <Input
            id="wd-amt"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Narration (optional)" htmlFor="wd-narr">
            <Input
              id="wd-narr"
              value={narration}
              onChange={(e) => setNarration(e.target.value)}
              placeholder="What's it for?"
              maxLength={255}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" loading={busy}>
            <Banknote className="h-4 w-4" aria-hidden="true" />
            Request withdrawal
          </Button>
        </div>
      </form>
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {ok && (
        <div className="mt-3">
          <Alert tone="success">{ok}</Alert>
        </div>
      )}
    </Card>
  );
}

function RequestList({
  requests,
  onCancel,
}: {
  requests: WithdrawalResponse[];
  onCancel: () => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancel = async (id: number) => {
    setBusyId(id);
    setError(null);
    try {
      await authFetch((t) => withdrawalsApi.cancel(t, id));
      await onCancel();
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border px-5 py-4">
        <IconChip icon={ArrowUpRight} tone="slate" className="h-9 w-9" />
        <h3 className="text-base font-bold text-fg">Your requests</h3>
      </div>
      {error && (
        <div className="px-5 pt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {requests.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">No withdrawal requests yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {requests.map((w) => (
            <li key={w.id} className="flex items-center gap-3 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-fg">
                  {naira(w.amount)}
                  {w.accountNo ? <span className="font-normal text-muted"> from {fmtNo(w.accountNo)}</span> : null}
                </p>
                <p className="tabular text-xs text-muted">
                  {dateTime(w.createdAt)} · {w.requestNo}
                  {w.status === "REJECTED" && w.rejectionReason ? ` · ${w.rejectionReason}` : ""}
                </p>
              </div>
              <Badge value={w.status} />
              {w.status === "PENDING" && (
                <Button
                  variant="ghost"
                  disabled={busyId === w.id}
                  onClick={() => void cancel(w.id)}
                  aria-label="Cancel request"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Cancel
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function WithdrawalsPage() {
  return (
    <AppShell>
      <WithdrawalsBody />
    </AppShell>
  );
}
