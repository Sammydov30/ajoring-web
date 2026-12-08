"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, IconChip } from "@/components/ui";

// Where the gateway returns the member's browser after checkout. The payment is
// confirmed server-side by the gateway webhook, not here, so this page simply
// reassures the member and points them back - their balance updates once the
// webhook lands (usually within seconds).
export default function FundingCallbackPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-md">
        <Card className="p-8 text-center">
          <IconChip icon={CheckCircle2} tone="emerald" className="mx-auto h-14 w-14" />
          <h2 className="mt-4 text-xl font-extrabold text-fg">Thanks - we&apos;re confirming your payment</h2>
          <p className="mt-2 text-sm text-muted">
            Your balance will update automatically once the payment is confirmed, usually within a few
            seconds. You can check the status on the funding page.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/funding">
              <Button variant="secondary" className="w-full sm:w-auto">
                View funding status
              </Button>
            </Link>
            <Link href="/accounts">
              <Button className="w-full sm:w-auto">Go to accounts</Button>
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
