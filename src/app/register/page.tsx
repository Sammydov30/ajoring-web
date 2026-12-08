"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth-context";
import { toFormError } from "@/lib/errors";
import { AuthLayout } from "@/components/AuthLayout";
import { Alert, Button, Field, Input } from "@/components/ui";
import { PasswordInput } from "@/components/PasswordInput";
import { GoogleButton } from "@/components/GoogleButton";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});
    setSubmitting(true);
    try {
      await register(email, password, phone);
      router.replace("/dashboard");
    } catch (err) {
      const { message, fields } = toFormError(err);
      setError(message);
      setFields(fields);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join your cooperative in a minute"
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Email" htmlFor="email" error={fields.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            invalid={!!fields.email}
            required
          />
        </Field>
        <Field label="Phone" htmlFor="phone" hint="Optional - used for SMS alerts" error={fields.phone}>
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+2348012345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            invalid={!!fields.phone}
          />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters" error={fields.password}>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            invalid={!!fields.password}
            required
          />
        </Field>
        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
        <GoogleButton onSuccess={() => router.replace("/dashboard")} />
      </form>
    </AuthLayout>
  );
}
