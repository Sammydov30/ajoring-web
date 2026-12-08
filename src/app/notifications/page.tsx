"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, CheckCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/AppShell";
import { Alert, Badge, Button, Card, IconChip, Spinner } from "@/components/ui";
import { notificationsApi, type NotificationResponse } from "@/lib/api";
import { dateTime } from "@/lib/format";

function NotificationsBody() {
  const { authFetch } = useAuth();
  const [items, setItems] = useState<NotificationResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const page = await authFetch((t) => notificationsApi.list(t));
    setItems(page.content);
    setError(null);
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const page = await authFetch((t) => notificationsApi.list(t));
        if (active) {
          setItems(page.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load notifications.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch]);

  const unread = items.filter((n) => !n.read).length;

  const markRead = async (n: NotificationResponse) => {
    if (n.read) return;
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    try {
      await authFetch((t) => notificationsApi.markRead(t, n.id));
    } catch {
      void load();
    }
  };

  const markAll = async () => {
    setBusy(true);
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    try {
      await authFetch((t) => notificationsApi.markAllRead(t));
    } catch {
      void load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-fg">Notifications</h2>
          <p className="mt-1 text-sm text-muted">
            {unread > 0 ? `${unread} unread` : "You're all caught up."}
          </p>
        </div>
        {unread > 0 && (
          <Button variant="ghost" onClick={() => void markAll()} loading={busy}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all read
          </Button>
        )}
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {!loaded ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7 text-brand-500" />
        </div>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 px-5 py-16 text-center">
          <IconChip icon={BellOff} tone="slate" className="h-11 w-11" />
          <p className="text-sm text-muted">No notifications yet.</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => void markRead(n)}
                  className={
                    "flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-surface-2 " +
                    (n.read ? "" : "bg-brand-500/[0.06]")
                  }
                >
                  <IconChip icon={Bell} tone={n.read ? "slate" : "brand"} className="mt-0.5 h-9 w-9" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-fg">{n.title}</p>
                      {!n.read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                    <p className="tabular mt-1.5 text-xs text-muted">{dateTime(n.createdAt)}</p>
                  </div>
                  <Badge value={n.category} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <AppShell>
      <NotificationsBody />
    </AppShell>
  );
}
