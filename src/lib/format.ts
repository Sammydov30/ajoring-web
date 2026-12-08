// Shared formatting so money and dates read the same on every screen.

const NAIRA = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format an amount as Nigerian Naira, e.g. ₦3,799.50. */
export function naira(amount: number): string {
  return NAIRA.format(amount);
}

/** A short date, e.g. 23 Apr 2025. */
export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** Date with time, e.g. 23 Apr 2025, 14:05. */
export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Group a 10-digit NUBAN for readability, e.g. 012 345 6789. */
export function accountNo(value: string): string {
  return value.length === 10 ? `${value.slice(0, 3)} ${value.slice(3, 6)} ${value.slice(6)}` : value;
}
