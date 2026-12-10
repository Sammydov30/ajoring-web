"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Landmark, Plus, HandCoins, CalendarClock, XCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, Spinner, StatTile } from "@/components/ui";
import Link from "next/link";
import { accountsApi, loansApi, type LoanResponse } from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { naira, shortDate } from "@/lib/format";

function LoansBody() {
  const { authFetch } = useAuth();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const fetchList = useCallback(() => authFetch((t) => loansApi.listMine(t)), [authFetch]);

  const load = useCallback(async () => {
    try {
      const page = await fetchList();
      setLoans(page.content);
      setError(null);
    } catch {
      setError("Could not load your loans.");
    } finally {
      setLoaded(true);
    }
  }, [fetchList]);

  // Skipped until the member has a profile, so a profile-less user never sees a
  // 404; the ProfileNotice is shown instead.
  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const page = await fetchList();
        if (active) {
          setLoans(page.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your loans.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchList, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const active = loans.filter((l) => l.status === "DISBURSED");
  const owed = active.reduce((s, l) => s + l.totalOutstanding, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-fg">Loans</h2>
          <p className="mt-1 text-sm text-muted">Apply for a loan and track your repayments.</p>
        </div>
        {profile && kycApproved && (
          <Button variant="secondary" onClick={() => setApplying((v) => !v)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Apply for a loan
          </Button>
        )}
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {!profileLoaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : !profile ? (
        <ProfileNotice action="apply for a loan" />
      ) : !kycApproved ? (
        <Alert tone="info">Your KYC must be approved before you can apply for a loan.</Alert>
      ) : null}

      {profile && !loaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : profile ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatTile icon={Landmark} label="Active loans" tone="brand">
              {active.length}
            </StatTile>
            <StatTile icon={HandCoins} label="Total outstanding" tone="amber">
              <span className="tabular">{naira(owed)}</span>
            </StatTile>
          </div>

          {applying && (
            <ApplyLoanForm
              onDone={async () => {
                setApplying(false);
                await load();
              }}
            />
          )}

          {loans.length === 0 ? (
            <Card className="p-8 text-center">
              <IconChip icon={Landmark} tone="brand" className="mx-auto h-12 w-12" />
              <p className="mt-3 text-sm font-semibold text-fg">No loans yet</p>
              <p className="mt-1 text-sm text-muted">
                {kycApproved
                  ? "Apply for a loan and it will be reviewed by a loan officer."
                  : "Complete KYC verification to apply for a loan."}
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {loans.map((l) => (
                <LoanRow
                  key={l.id}
                  loan={l}
                  expanded={l.id === selectedId}
                  onToggle={() => setSelectedId(l.id === selectedId ? null : l.id)}
                  onChanged={load}
                />
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

function ApplyLoanForm({ onDone }: { onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const [principal, setPrincipal] = useState("");
  const [termMonths, setTermMonths] = useState("6");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await authFetch((t) =>
        loansApi.apply(t, {
          principal: Number(principal),
          termMonths: Number(termMonths),
          purpose: purpose.trim() || null,
        }),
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
      <h3 className="text-base font-bold text-fg">Apply for a loan</h3>
      <p className="mt-1 text-sm text-muted">
        Interest is charged at the cooperative&apos;s current rate and spread evenly over the term.
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₦)" htmlFor="principal">
          <Input
            id="principal"
            type="number"
            min="0.01"
            step="0.01"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            placeholder="100000.00"
            required
          />
        </Field>
        <Field label="Term (months)" htmlFor="term">
          <Input
            id="term"
            type="number"
            min="1"
            max="60"
            value={termMonths}
            onChange={(e) => setTermMonths(e.target.value)}
            required
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Purpose (optional)" htmlFor="purpose">
            <Input
              id="purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Business expansion"
              maxLength={255}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" loading={busy}>
            Submit application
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

function LoanRow({
  loan,
  expanded,
  onToggle,
  onChanged,
}: {
  loan: LoanResponse;
  expanded: boolean;
  onToggle: () => void;
  onChanged: () => Promise<void>;
}) {
  return (
    <Card className={expanded ? "border-brand-500/50 ring-1 ring-brand-500/30" : ""}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-4 p-5 text-left"
      >
        <IconChip icon={Landmark} tone="brand" className="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-bold text-fg">
            <span className="tabular">{loan.loanNo}</span>
            <Badge value={loan.status} />
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {naira(loan.principal)} · {loan.termMonths} months
            {loan.purpose ? ` · ${loan.purpose}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Outstanding</p>
          <p className="tabular text-base font-bold text-fg">{naira(loan.totalOutstanding)}</p>
        </div>
      </button>
      {expanded && <LoanDetail loanId={loan.publicId} onChanged={onChanged} />}
    </Card>
  );
}

function LoanDetail({ loanId, onChanged }: { loanId: string; onChanged: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchLoan = useCallback(() => authFetch((t) => loansApi.get(t, loanId)), [authFetch, loanId]);

  const reload = useCallback(async () => {
    try {
      setLoan(await fetchLoan());
      setError(null);
    } catch {
      setError("Could not load the loan.");
    }
  }, [fetchLoan]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const l = await fetchLoan();
        if (active) {
          setLoan(l);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load the loan.");
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchLoan]);

  if (error) {
    return (
      <div className="border-t border-border p-5">
        <Alert tone="error">{error}</Alert>
      </div>
    );
  }
  if (!loan) {
    return (
      <div className="flex justify-center border-t border-border py-10">
        <Spinner className="h-6 w-6 text-brand-500" />
      </div>
    );
  }

  const afterChange = async () => {
    await reload();
    await onChanged();
  };

  return (
    <div className="space-y-5 border-t border-border p-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Term label="Principal" value={naira(loan.principal)} />
        <Term label="Interest" value={`${naira(loan.totalInterest)} @ ${loan.annualRatePercent}%`} />
        <Term label="Outstanding" value={naira(loan.totalOutstanding)} />
      </div>

      {loan.status === "REJECTED" && loan.rejectionReason && (
        <Alert tone="error">Rejected: {loan.rejectionReason}</Alert>
      )}
      {loan.status === "APPLIED" && (
        <Alert tone="info">Your application is awaiting review by a loan officer.</Alert>
      )}
      {loan.status === "APPROVED" && (
        <Alert tone="success">Approved - awaiting disbursement to your savings account.</Alert>
      )}
      {loan.status === "CLOSED" && <Alert tone="success">This loan is fully repaid. 🎉</Alert>}

      {loan.schedule.length > 0 && <Schedule loan={loan} />}

      {loan.status === "DISBURSED" && <RepayForm loanId={loan.publicId} max={loan.totalOutstanding} onDone={afterChange} />}

      {loan.status === "APPLIED" && (
        <Button
          variant="danger"
          onClick={async () => {
            await authFetch((t) => loansApi.cancel(t, loan.publicId));
            await afterChange();
          }}
        >
          <XCircle className="h-4 w-4" aria-hidden="true" />
          Withdraw application
        </Button>
      )}
    </div>
  );
}

function Term({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2/50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="tabular mt-1 text-sm font-bold text-fg">{value}</p>
    </div>
  );
}

function Schedule({ loan }: { loan: LoanResponse }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-2/50 text-left text-xs uppercase tracking-wide text-muted">
            <th className="px-3 py-2.5 font-semibold">#</th>
            <th className="px-3 py-2.5 font-semibold">Due</th>
            <th className="px-3 py-2.5 text-right font-semibold">Principal</th>
            <th className="px-3 py-2.5 text-right font-semibold">Interest</th>
            <th className="px-3 py-2.5 text-right font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {loan.schedule.map((i) => (
            <tr key={i.installmentNo}>
              <td className="tabular px-3 py-2.5 text-muted">{i.installmentNo}</td>
              <td className="px-3 py-2.5 text-fg">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  {shortDate(i.dueDate)}
                </span>
              </td>
              <td className="tabular px-3 py-2.5 text-right text-fg">{naira(i.principalDue)}</td>
              <td className="tabular px-3 py-2.5 text-right text-fg">{naira(i.interestDue)}</td>
              <td className="px-3 py-2.5 text-right">
                <Badge value={i.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RepayForm({ loanId, max, onDone }: { loanId: string; max: number; onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savings, setSavings] = useState<number | null>(null);
  const idemRef = useRef<string | null>(null);

  const fetchSavings = useCallback(async () => {
    const accts = await authFetch((t) => accountsApi.list(t));
    return accts.content
      .filter((a) => a.type === "SAVINGS")
      .reduce((sum, a) => sum + a.balance, 0);
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const bal = await fetchSavings();
        if (active) setSavings(bal);
      } catch {
        // Non-blocking: the repayment itself still reports insufficient funds.
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchSavings]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    if (!idemRef.current) idemRef.current = crypto.randomUUID();
    try {
      await authFetch((t) => loansApi.repay(t, loanId, Number(amount), idemRef.current as string));
      idemRef.current = null;
      setAmount("");
      const [, bal] = await Promise.all([onDone(), fetchSavings().catch(() => null)]);
      if (bal != null) setSavings(bal);
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const entered = Number(amount);
  const shortfall = savings != null && entered > 0 && entered > savings;

  return (
    <Card className="p-5">
      <div className="flex items-center gap-2">
        <IconChip icon={HandCoins} tone="brand" className="h-9 w-9" />
        <h4 className="text-sm font-bold text-fg">Make a repayment</h4>
      </div>
      <p className="mt-1 text-xs text-muted">
        Paid from your savings account. Interest is cleared first, then principal.
      </p>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2 text-sm">
        <span className="text-muted">Savings balance</span>
        <span className="tabular font-bold text-fg">{savings == null ? "—" : naira(savings)}</span>
      </div>
      {savings === 0 && (
        <div className="mt-2">
          <Alert tone="info">
            Your savings balance is ₦0.{" "}
            <Link href="/funding" className="font-semibold underline">
              Add money
            </Link>{" "}
            to your savings first, then repay.
          </Alert>
        </div>
      )}
      <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-44 flex-1">
          <Field label="Amount (₦)" htmlFor="repay-amt" hint={`Outstanding ${naira(max)}`}>
            <Input
              id="repay-amt"
              type="number"
              min="0.01"
              step="0.01"
              max={max}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </Field>
        </div>
        <Button type="submit" loading={busy} disabled={shortfall}>
          Repay
        </Button>
        <Button type="button" variant="ghost" onClick={() => setAmount(String(max))}>
          Pay full
        </Button>
      </form>
      {shortfall && (
        <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
          That is more than your savings balance. Add money to your savings, or enter a smaller amount.
        </p>
      )}
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </Card>
  );
}

export default function LoansPage() {
  return (
    <AppShell>
      <LoansBody />
    </AppShell>
  );
}
