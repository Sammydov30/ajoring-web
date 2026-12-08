"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { authApi } from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { AuthLayout } from "@/components/AuthLayout";
import { Alert, Button, Field, PageLoader } from "@/components/ui";
import { PasswordInput } from "@/components/PasswordInput";

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});
    if (password !== confirm) {
      setFields({ confirm: "Passwords do not match" });
      return;
    }
    setSubmitting(true);
    try {
      await authApi.confirmPasswordReset(token, password);
      setDone(true);
    } catch (err) {
      const e = toFormError(err);
      setError(e.message);
      setFields(e.fields);
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout title="Invalid reset link" subtitle="This link is missing its token">
        <Alert tone="error">
          Please open the most recent reset link from your email, or{" "}
          <Link href="/forgot-password" className="font-semibold underline">
            request a new one
          </Link>
          .
        </Alert>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout
        title="Password updated"
        footer={
          <Link href="/login" className="font-semibold text-brand-700 hover:underline">
            Continue to sign in
          </Link>
        }
      >
        <Alert tone="success">
          Your password has been changed and all sessions were signed out. You can now sign in with
          your new password.
        </Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Enter and confirm your new password">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="New password" htmlFor="password" hint="At least 8 characters" error={fields.newPassword}>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            invalid={!!fields.newPassword}
            required
          />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm" error={fields.confirm}>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            invalid={!!fields.confirm}
            required
          />
        </Field>
        <Button type="submit" loading={submitting} className="w-full">
          Update password
        </Button>
      </form>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ResetForm />
    </Suspense>
  );
}
