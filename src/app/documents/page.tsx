"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  KYC_DOCUMENT_TYPES,
  kycApi,
  type KycDocumentResponse,
  type KycDocumentType,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useMemberProfile } from "@/lib/use-member";
import { toFormError } from "@/lib/errors";
import { AppShell } from "@/components/AppShell";
import { Alert, Button, Card, Field, Select, Spinner } from "@/components/ui";

const TYPE_LABELS: Record<KycDocumentType, string> = {
  NATIONAL_ID: "National ID",
  PASSPORT: "Passport",
  DRIVERS_LICENSE: "Driver's licence",
  UTILITY_BILL: "Utility bill",
  PHOTO: "Photograph",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentsBody() {
  const { authFetch } = useAuth();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const memberId = profile?.id ?? null;

  const [docs, setDocs] = useState<KycDocumentResponse[]>([]);
  const [listed, setListed] = useState(false);
  const [listError, setListError] = useState("");

  const [type, setType] = useState<KycDocumentType>("NATIONAL_ID");
  const [file, setFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadOk, setUploadOk] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busyDocId, setBusyDocId] = useState<number | null>(null);
  const [fileKey, setFileKey] = useState(0); // bump to clear the file <input>

  // Returns the document list (empty until a profile exists). No state updates,
  // so it is safe to call from both the mount effect and after an upload.
  const fetchDocs = useCallback(async (): Promise<KycDocumentResponse[]> => {
    if (!memberId) return [];
    return authFetch((t) => kycApi.list(t, memberId));
  }, [authFetch, memberId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchDocs();
        if (active) {
          setDocs(list);
          setListError("");
        }
      } catch (err) {
        if (active) setListError(toFormError(err).message);
      } finally {
        if (active) setListed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchDocs]);

  const reloadDocs = useCallback(async () => {
    try {
      setDocs(await fetchDocs());
      setListError("");
    } catch (err) {
      setListError(toFormError(err).message);
    } finally {
      setListed(true);
    }
  }, [fetchDocs]);

  async function onUpload(e: FormEvent) {
    e.preventDefault();
    if (!memberId || !file) return;
    setUploadError("");
    setUploadOk("");
    setUploading(true);
    try {
      await authFetch((t) => kycApi.upload(t, memberId, type, file));
      setUploadOk(`Uploaded ${TYPE_LABELS[type]}.`);
      setFile(null);
      setFileKey((k) => k + 1);
      await reloadDocs();
    } catch (err) {
      setUploadError(toFormError(err).message);
    } finally {
      setUploading(false);
    }
  }

  async function onDownload(doc: KycDocumentResponse) {
    if (!memberId) return;
    setBusyDocId(doc.id);
    try {
      const blob = await authFetch((t) => kycApi.download(t, memberId, doc.id));
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setListError(toFormError(err).message);
    } finally {
      setBusyDocId(null);
    }
  }

  if (!profileLoaded) {
    return (
      <div className="flex justify-center py-12">
        <Spinner className="h-7 w-7 text-brand-700" />
      </div>
    );
  }

  if (!profile) {
    return (
      <Alert tone="info">
        Create your{" "}
        <Link href="/profile" className="font-semibold underline">
          member profile
        </Link>{" "}
        before uploading documents.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">KYC documents</h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload identity and address documents (JPEG, PNG or PDF, up to 5&nbsp;MB).
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900">Upload a document</h2>
        <form onSubmit={onUpload} className="mt-4 space-y-5">
          {uploadError && <Alert tone="error">{uploadError}</Alert>}
          {uploadOk && <Alert tone="success">{uploadOk}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Document type" htmlFor="type">
              <Select id="type" value={type} onChange={(e) => setType(e.target.value as KycDocumentType)}>
                {KYC_DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="File" htmlFor="file">
              <input
                id="file"
                key={fileKey}
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
                required
              />
            </Field>
          </div>
          <Button type="submit" loading={uploading} disabled={!file}>
            Upload
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-slate-900">Your documents</h2>
        {listError && (
          <div className="mt-4">
            <Alert tone="error">{listError}</Alert>
          </div>
        )}
        {!listed ? (
          <div className="flex justify-center py-8">
            <Spinner className="h-6 w-6 text-brand-700" />
          </div>
        ) : docs.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No documents uploaded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {docs.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {TYPE_LABELS[doc.type]} · <span className="font-normal text-slate-600">{doc.originalName}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatSize(doc.sizeBytes)} · {new Date(doc.uploadedAt).toLocaleString()}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  loading={busyDocId === doc.id}
                  onClick={() => void onDownload(doc)}
                >
                  View
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <AppShell>
      <DocumentsBody />
    </AppShell>
  );
}
