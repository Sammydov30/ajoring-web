"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Wallet,
  PiggyBank,
  Landmark,
  Plus,
  Send,
  ReceiptText,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, Select, Spinner, StatTile } from "@/components/ui";
import {
  accountsApi,
  OPENABLE_ACCOUNT_TYPES,
  type AccountResponse,
  type AccountType,
  type StatementLine,
  type TransactionReceipt,
} from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { accountNo as fmtNo, dateTime, naira } from "@/lib/format";

const TYPE_ICON: Record<AccountType, typeof Wallet> = {
  SAVINGS: PiggyBank,
  SHARES: Wallet,
  LOAN: Landmark,
};

function AccountsBody() {
  const { authFetch } = useAuth();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const fetchList = useCallback(() => authFetch((t) => accountsApi.list(t)), [authFetch]);

  // Reusable reload for event handlers (open account, after a transfer).
  const load = useCallback(async () => {
    try {
      const page = await fetchList();
      setAccounts(page.content);
      setError(null);
    } catch {
      setError("Could not load your accounts.");
    } finally {
      setLoaded(true);
    }
  }, [fetchList]);

  // Initial load: setState only after the await, guarded, as the house pattern.
  // Skipped until the member has a profile, so a profile-less user never sees a
  // 404; the ProfileNotice is shown instead.
  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const page = await fetchList();
        if (active) {
          setAccounts(page.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your accounts.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchList, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const ownedTypes = new Set(accounts.map((a) => a.type));
  const openable = OPENABLE_ACCOUNT_TYPES.filter((t) => !ownedTypes.has(t));
  const total = accounts.reduce((sum, a) => sum + a.balance, 0);
  const selected = accounts.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-fg">Accounts</h2>
          <p className="mt-1 text-sm text-muted">Your savings, shares and loan accounts.</p>
        </div>
        {profile && openable.length > 0 && kycApproved && (
          <Button variant="secondary" onClick={() => setOpening((v) => !v)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Open account
          </Button>
        )}
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {!profileLoaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : !profile ? (
        <ProfileNotice action="open an account" />
      ) : !kycApproved ? (
        <Alert tone="info">
          Your KYC must be approved before you can open an account or transact. Check your{" "}
          <a href="/dashboard" className="font-semibold underline">
            dashboard
          </a>{" "}
          for status.
        </Alert>
      ) : null}

      {profile && !loaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : profile ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatTile icon={Wallet} label="Total balance" tone="brand">
              <span className="tabular">{naira(total)}</span>
            </StatTile>
            <StatTile icon={ReceiptText} label="Open accounts" tone="emerald">
              {accounts.length}
            </StatTile>
          </div>

          {opening && openable.length > 0 && (
            <OpenAccountForm
              openable={openable}
              onDone={async () => {
                setOpening(false);
                await load();
              }}
            />
          )}

          {accounts.length === 0 ? (
            <Card className="p-8 text-center">
              <IconChip icon={Wallet} tone="brand" className="mx-auto h-12 w-12" />
              <p className="mt-3 text-sm font-semibold text-fg">You have no accounts yet</p>
              <p className="mt-1 text-sm text-muted">
                {kycApproved
                  ? "Open a savings or shares account to get started."
                  : "Complete KYC verification, then open your first account."}
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {accounts.map((a) => (
                <AccountCard
                  key={a.id}
                  account={a}
                  selected={a.id === selectedId}
                  onSelect={() => setSelectedId(a.id === selectedId ? null : a.id)}
                />
              ))}
            </div>
          )}

          {selected && (
            <AccountDetail account={selected} onTransferDone={load} />
          )}
        </>
      ) : null}
    </div>
  );
}

function OpenAccountForm({
  openable,
  onDone,
}: {
  openable: readonly AccountType[];
  onDone: () => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const [type, setType] = useState<AccountType>(openable[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await authFetch((t) => accountsApi.open(t, type as (typeof OPENABLE_ACCOUNT_TYPES)[number]));
      await onDone();
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <h3 className="text-base font-bold text-fg">Open a new account</h3>
      <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <Field label="Account type" htmlFor="acct-type">
            <Select id="acct-type" value={type} onChange={(e) => setType(e.target.value as AccountType)}>
              {openable.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0) + t.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Button type="submit" loading={busy}>
          Open account
        </Button>
      </form>
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </Card>
  );
}

function AccountCard({
  account,
  selected,
  onSelect,
}: {
  account: AccountResponse;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = TYPE_ICON[account.type];
  return (
    <Card className={`p-5 transition-colors ${selected ? "border-brand-500/50 ring-1 ring-brand-500/30" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconChip icon={Icon} tone="brand" className="h-11 w-11" />
          <div>
            <p className="text-sm font-bold text-fg">
              {account.type.charAt(0) + account.type.slice(1).toLowerCase()}
            </p>
            <p className="tabular mt-0.5 text-xs text-muted">{fmtNo(account.accountNo)}</p>
          </div>
        </div>
        <Badge value={account.status} />
      </div>
      <p className="tabular mt-4 text-2xl font-extrabold tracking-tight text-fg">{naira(account.balance)}</p>
      <div className="mt-4 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onSelect}>
          <ReceiptText className="h-4 w-4" aria-hidden="true" />
          {selected ? "Hide" : "Statement"}
        </Button>
      </div>
    </Card>
  );
}

function AccountDetail({
  account,
  onTransferDone,
}: {
  account: AccountResponse;
  onTransferDone: () => Promise<void>;
}) {
  const canSend = account.type !== "LOAN" && account.status === "ACTIVE";
  return (
    <div className="space-y-4">
      {canSend && <TransferForm fromId={account.publicId} onDone={onTransferDone} />}
      <Statement accountId={account.publicId} />
    </div>
  );
}

function TransferForm({ fromId, onDone }: { fromId: string; onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const [toAccountNo, setToAccountNo] = useState("");
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<TransactionReceipt | null>(null);
  // One idempotency key per compose; reused on retry, reset after success.
  const idemRef = useRef<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setReceipt(null);
    if (!idemRef.current) idemRef.current = crypto.randomUUID();
    try {
      const r = await authFetch((t) =>
        accountsApi.transfer(
          t,
          fromId,
          { toAccountNo: toAccountNo.trim(), amount: Number(amount), narration: narration.trim() || null },
          idemRef.current as string,
        ),
      );
      setReceipt(r);
      idemRef.current = null;
      setToAccountNo("");
      setAmount("");
      setNarration("");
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
        <IconChip icon={Send} tone="brand" className="h-9 w-9" />
        <h3 className="text-base font-bold text-fg">Send money</h3>
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Recipient account number" htmlFor="to-no" hint="10-digit NUBAN">
          <Input
            id="to-no"
            inputMode="numeric"
            value={toAccountNo}
            onChange={(e) => setToAccountNo(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="0123456789"
            required
          />
        </Field>
        <Field label="Amount (₦)" htmlFor="amt">
          <Input
            id="amt"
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
          <Field label="Narration (optional)" htmlFor="narr">
            <Input
              id="narr"
              value={narration}
              onChange={(e) => setNarration(e.target.value)}
              placeholder="What's it for?"
              maxLength={255}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" loading={busy}>
            <Send className="h-4 w-4" aria-hidden="true" />
            Send
          </Button>
        </div>
      </form>
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {receipt && (
        <div className="mt-3">
          <Alert tone="success">
            Sent {naira(receipt.amount)}. Reference <span className="tabular font-semibold">{receipt.reference}</span>.
            New balance {naira(receipt.balance)}.
          </Alert>
        </div>
      )}
    </Card>
  );
}

const PAGE_SIZE = 10;

function Statement({ accountId }: { accountId: string }) {
  const { authFetch } = useAuth();
  const [lines, setLines] = useState<StatementLine[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    (p: number) => authFetch((t) => accountsApi.statement(t, accountId, p, PAGE_SIZE)),
    [authFetch, accountId],
  );

  // Page navigation (from the Prev/Next handlers) - setState in a handler is fine.
  const go = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const res = await fetchPage(p);
        setLines(res.content);
        setTotalPages(Math.max(1, res.totalPages));
        setPage(p);
        setError(null);
      } catch {
        setError("Could not load the statement.");
      } finally {
        setLoading(false);
      }
    },
    [fetchPage],
  );

  // Initial load (and reset to page 0 when the account changes, via fetchPage dep).
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchPage(0);
        if (active) {
          setLines(res.content);
          setTotalPages(Math.max(1, res.totalPages));
          setPage(0);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load the statement.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchPage]);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <IconChip icon={ReceiptText} tone="slate" className="h-9 w-9" />
          <h3 className="text-base font-bold text-fg">Statement</h3>
        </div>
      </div>
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="h-6 w-6 text-brand-500" />
        </div>
      ) : error ? (
        <div className="p-5">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : lines.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">No transactions yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {lines.map((l) => {
            const credit = l.direction === "CREDIT";
            return (
              <li key={l.reference} className="flex items-center gap-3 px-5 py-3.5">
                <IconChip
                  icon={credit ? ArrowDownLeft : ArrowUpRight}
                  tone={credit ? "emerald" : "red"}
                  className="h-9 w-9"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-fg">
                    {l.narration || l.type.charAt(0) + l.type.slice(1).toLowerCase()}
                  </p>
                  <p className="tabular text-xs text-muted">
                    {dateTime(l.postedAt)} · {l.reference}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`tabular text-sm font-bold ${credit ? "text-emerald-600 dark:text-emerald-400" : "text-fg"}`}>
                    {credit ? "+" : "-"}
                    {naira(l.amount)}
                  </p>
                  <p className="tabular text-xs text-muted">{naira(l.balanceAfter)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border px-5 py-3">
          <Button variant="ghost" disabled={page === 0 || loading} onClick={() => void go(page - 1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Prev
          </Button>
          <span className="text-xs text-muted">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            variant="ghost"
            disabled={page >= totalPages - 1 || loading}
            onClick={() => void go(page + 1)}
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </Card>
  );
}

export default function AccountsPage() {
  return (
    <AppShell>
      <AccountsBody />
    </AppShell>
  );
}
