"use client";

import { useState, type FormEvent } from "react";
import { membersApi, type MemberProfileInput, type MemberResponse } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { toFormError } from "@/lib/errors";
import { AppShell } from "@/components/AppShell";
import { Alert, Badge, Button, Card, Field, Input, Spinner, Textarea } from "@/components/ui";

/**
 * The create/edit form. Keyed on the loaded profile so its initial state comes
 * from props on mount - no effect syncing required.
 */
function ProfileForm({
  profile,
  onSaved,
}: {
  profile: MemberResponse | null;
  onSaved: (p: MemberResponse) => void;
}) {
  const { authFetch } = useAuth();
  const isCreate = !profile;
  const locked = profile?.kycStatus === "APPROVED";

  const [firstName, setFirstName] = useState(profile?.firstName ?? "");
  const [lastName, setLastName] = useState(profile?.lastName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(profile?.dateOfBirth ?? "");
  const [address, setAddress] = useState(profile?.address ?? "");
  const [bvn, setBvn] = useState("");

  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFields({});
    setMessage("");
    setFailure("");
    setSubmitting(true);
    const payload: MemberProfileInput = {
      firstName,
      lastName,
      dateOfBirth: dateOfBirth || null,
      address: address || null,
      bvn: bvn || undefined,
    };
    try {
      const saved = isCreate
        ? await authFetch((t) => membersApi.createMyProfile(t, payload))
        : await authFetch((t) => membersApi.updateMyProfile(t, payload));
      onSaved(saved);
      setBvn("");
      setMessage(isCreate ? "Profile created. Next, upload your documents." : "Profile updated.");
    } catch (err) {
      const e = toFormError(err);
      setFailure(e.message);
      setFields(e.fields);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {message && <Alert tone="success">{message}</Alert>}
      {locked && (
        <Alert tone="info">
          Your KYC is approved, so your profile is locked. Contact support to make changes.
        </Alert>
      )}
      <Card className="p-6">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {failure && <Alert tone="error">{failure}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="First name" htmlFor="firstName" error={fields.firstName}>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                invalid={!!fields.firstName}
                disabled={locked}
                required
              />
            </Field>
            <Field label="Last name" htmlFor="lastName" error={fields.lastName}>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                invalid={!!fields.lastName}
                disabled={locked}
                required
              />
            </Field>
          </div>
          <Field label="Date of birth" htmlFor="dob" error={fields.dateOfBirth}>
            <Input
              id="dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              invalid={!!fields.dateOfBirth}
              disabled={locked}
            />
          </Field>
          <Field label="Address" htmlFor="address" error={fields.address}>
            <Textarea
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={locked}
            />
          </Field>
          <Field
            label="BVN"
            htmlFor="bvn"
            hint={
              profile?.bvnMasked
                ? `On file: ${profile.bvnMasked}. Enter a new 11-digit BVN to replace it.`
                : "Your 11-digit Bank Verification Number. Stored encrypted."
            }
            error={fields.bvn}
          >
            <Input
              id="bvn"
              inputMode="numeric"
              maxLength={11}
              value={bvn}
              onChange={(e) => setBvn(e.target.value.replace(/\D/g, ""))}
              invalid={!!fields.bvn}
              disabled={locked}
              placeholder={profile?.bvnMasked ? "•••••••••••" : "12345678901"}
            />
          </Field>

          {!locked && (
            <Button type="submit" loading={submitting}>
              {isCreate ? "Create profile" : "Save changes"}
            </Button>
          )}
        </form>
      </Card>
    </>
  );
}

function ProfileBody() {
  const { profile, loaded, error, setProfile } = useMemberProfile();

  if (!loaded) {
    return (
      <div className="flex justify-center py-12">
        <Spinner className="h-7 w-7 text-brand-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-fg">Member profile</h1>
          <p className="mt-1 text-sm text-muted">
            {profile ? "Your know-your-customer details." : "Set up your profile to begin verification."}
          </p>
          {profile && (
            <p className="tabular mt-1 text-xs text-muted">
              Member no. <span className="font-semibold text-fg">{profile.memberNo}</span> · Reference{" "}
              <span className="select-all font-semibold text-fg" title={profile.publicId}>
                {profile.publicId}
              </span>
            </p>
          )}
        </div>
        {profile && <Badge value={profile.kycStatus} />}
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <ProfileForm key={profile?.id ?? "new"} profile={profile} onSaved={setProfile} />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AppShell>
      <ProfileBody />
    </AppShell>
  );
}
