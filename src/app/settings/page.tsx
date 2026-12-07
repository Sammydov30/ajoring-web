"use client";

import { useState, type FormEvent } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { toFormError } from "@/lib/errors";
import { AppShell } from "@/components/AppShell";
import { Alert, Button, Card, Field, Input } from "@/components/ui";

function SettingsBody() {
  const { user, authFetch } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    setFields({});
    if (next !== confirm) {
      setFields({ confirm: "Passwords do not match" });
      return;
    }
    setSubmitting(true);
    try {
      await authFetch((t) => authApi.changePassword(t, current, next));
      setOk("Password changed. Other sessions have been signed out.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      const e = toFormError(err);
      setError(e.message);
      setFields(e.fields);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your account and security.</p>
      </div>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900">Account</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-900">{user?.phone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Roles</dt>
            <dd className="font-medium text-slate-900">{user?.roles.join(", ")}</dd>
          </div>
        </dl>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900">Change password</h2>
        <form onSubmit={onSubmit} className="mt-4 max-w-md space-y-5" noValidate>
          {error && <Alert tone="error">{error}</Alert>}
          {ok && <Alert tone="success">{ok}</Alert>}
          <Field label="Current password" htmlFor="current" error={fields.currentPassword}>
            <Input
              id="current"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              invalid={!!fields.currentPassword}
              required
            />
          </Field>
          <Field label="New password" htmlFor="next" hint="At least 8 characters" error={fields.newPassword}>
            <Input
              id="next"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              invalid={!!fields.newPassword}
              required
            />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm" error={fields.confirm}>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              invalid={!!fields.confirm}
              required
            />
          </Field>
          <Button type="submit" loading={submitting}>
            Update password
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsBody />
    </AppShell>
  );
}
