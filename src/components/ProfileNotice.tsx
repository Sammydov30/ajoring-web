import Link from "next/link";
import { UserPlus } from "lucide-react";
import { Card, IconChip } from "./ui";

/**
 * Shown on member screens (accounts, loans) when the signed-in user has no
 * member profile yet. The API returns 404 for that case; rather than a generic
 * error we invite the user to set a profile up first, and the screen skips its
 * data fetch until one exists.
 */
export function ProfileNotice({ action }: { action: string }) {
  return (
    <Card className="flex flex-col items-start gap-4 p-6">
      <div className="flex items-center gap-4">
        <IconChip icon={UserPlus} tone="brand" className="h-11 w-11" />
        <div>
          <h3 className="text-base font-bold text-fg">Set up your profile first</h3>
          <p className="mt-1 text-sm text-muted">
            You need a member profile before you can {action}. It only takes a minute.
          </p>
        </div>
      </div>
      <Link
        href="/profile"
        className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        Set up profile
      </Link>
    </Card>
  );
}
