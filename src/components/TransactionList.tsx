import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { TransactionLine, TransferType } from "@/lib/api";
import { naira, dateTime, accountNo as fmtNo } from "@/lib/format";

const TYPE_LABEL: Record<TransferType, string> = {
  DEPOSIT: "Deposit",
  WITHDRAWAL: "Withdrawal",
  TRANSFER: "Transfer",
  LOAN_DISBURSEMENT: "Loan disbursement",
  REPAYMENT: "Loan repayment",
  REVERSAL: "Reversal",
};

function titled(t: string): string {
  return t.charAt(0) + t.slice(1).toLowerCase();
}

/** One transaction row: a credit/debit glyph, its label and account, and a signed amount. */
export function TransactionRow({ line }: { line: TransactionLine }) {
  const credit = line.direction === "CREDIT";
  const Icon = credit ? ArrowDownLeft : ArrowUpRight;
  return (
    <div className="flex items-center gap-3 py-3">
      <span
        className={
          credit
            ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success/12 text-success"
            : "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger/12 text-danger"
        }
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg">
          {TYPE_LABEL[line.type] ?? line.type}
          {line.narration ? <span className="font-normal text-muted"> - {line.narration}</span> : null}
        </p>
        <p className="text-xs text-muted">
          {titled(line.accountType)} - {fmtNo(line.accountNo)} - {dateTime(line.postedAt)}
        </p>
      </div>
      <span className={credit ? "tabular text-sm font-bold text-success" : "tabular text-sm font-bold text-danger"}>
        {credit ? "+" : "-"}
        {naira(line.amount)}
      </span>
    </div>
  );
}

/** A divided list of transaction rows. */
export function TransactionList({ lines }: { lines: TransactionLine[] }) {
  return (
    <div className="divide-y divide-border">
      {lines.map((line) => (
        <TransactionRow key={line.reference + line.accountNo + line.postedAt} line={line} />
      ))}
    </div>
  );
}
