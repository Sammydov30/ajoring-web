"use client";

import { useCallback, useEffect, useState } from "react";
import { Receipt, ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { AppShell } from "@/components/AppShell";
import { ProfileNotice } from "@/components/ProfileNotice";
import { TransactionList } from "@/components/TransactionList";
import { Alert, Card, IconChip, Spinner } from "@/components/ui";
import { accountsApi, type TransactionLine } from "@/lib/api";

const PAGE_SIZE = 20;

function TransactionsBody() {
  const { authFetch } = useAuth();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [lines, setLines] = useState<TransactionLine[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = useCallback(
    async (p: number) => {
      setLoaded(false);
      try {
        const res = await authFetch((t) => accountsApi.transactions(t, p, PAGE_SIZE));
        setLines(res.content);
        setTotalPages(Math.max(1, res.totalPages));
        setPage(p);
        setError(null);
      } catch {
        setError("Could not load your transactions.");
      } finally {
        setLoaded(true);
      }
    },
    [authFetch],
  );

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const res = await authFetch((t) => accountsApi.transactions(t, 0, PAGE_SIZE));
        if (active) {
          setLines(res.content);
          setTotalPages(Math.max(1, res.totalPages));
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your transactions.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-fg">Transactions</h2>
        <p className="mt-1 text-sm text-muted">Every movement across your accounts, newest first.</p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {!profileLoaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : !profile ? (
        <ProfileNotice action="see your transactions" />
      ) : !loaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : lines.length === 0 ? (
        <Card className="p-8 text-center">
          <IconChip icon={Receipt} tone="brand" className="mx-auto h-12 w-12" />
          <p className="mt-3 text-sm font-semibold text-fg">No transactions yet</p>
          <p className="mt-1 text-sm text-muted">Your deposits, transfers and repayments will appear here.</p>
        </Card>
      ) : (
        <Card className="px-5 py-2">
          <TransactionList lines={lines} />
          <div className="flex items-center justify-between border-t border-border py-3 text-sm">
            <span className="text-muted">
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 0}
                onClick={() => void go(page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 font-medium text-fg transition hover:bg-surface-2 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => void go(page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 font-medium text-fg transition hover:bg-surface-2 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <AppShell>
      <TransactionsBody />
    </AppShell>
  );
}
