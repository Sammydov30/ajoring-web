// Typed client for the AjoRing API. One place that knows the wire format:
// the base URL, the JSON shapes, and how the backend reports errors (RFC 9457
// ProblemDetail with a stable `code`). UI code calls these functions, never fetch.

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

// --- Wire types (mirror the backend DTOs) ---

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
}

export interface UserResponse {
  id: number;
  email: string;
  phone: string | null;
  status: string;
  roles: string[];
  createdAt: string;
}

export interface GoogleConfig {
  enabled: boolean;
  clientId: string | null;
}

export type KycStatus = "PENDING" | "APPROVED" | "REJECTED";

export const KYC_DOCUMENT_TYPES = [
  "NATIONAL_ID",
  "PASSPORT",
  "DRIVERS_LICENSE",
  "UTILITY_BILL",
  "PHOTO",
] as const;
export type KycDocumentType = (typeof KYC_DOCUMENT_TYPES)[number];

export interface MemberResponse {
  id: number;
  publicId: string;
  memberNo: string;
  userId: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  address: string | null;
  bvnMasked: string | null;
  kycStatus: KycStatus;
  rejectionReason: string | null;
  reviewedBy: number | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface KycDocumentResponse {
  id: number;
  type: KycDocumentType;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface MemberProfileInput {
  firstName: string;
  lastName: string;
  dateOfBirth?: string | null;
  address?: string | null;
  bvn?: string | null;
}

/** Mirrors the backend error body. UI switches on `code`, never on `detail`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly errors?: Record<string, string>;

  constructor(status: number, code: string, detail: string, errors?: Record<string, string>) {
    super(detail || code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.errors = errors;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  accessToken?: string | null;
  /** Sent as the Idempotency-Key header so a retried write runs exactly once. */
  idempotencyKey?: string;
}

async function parseError(response: Response, data: unknown): Promise<never> {
  const d = (data ?? {}) as { code?: string; detail?: string; errors?: Record<string, string> };
  throw new ApiError(
    response.status,
    d.code ?? "UNKNOWN",
    d.detail ?? response.statusText,
    d.errors,
  );
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, accessToken, idempotencyKey } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Could not reach the server. Is the API running?");
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) await parseError(response, data);
  return data as T;
}

export const authApi = {
  register: (email: string, password: string, phone?: string) =>
    request<UserResponse>("/auth/register", {
      method: "POST",
      body: { email, password, phone: phone || undefined },
    }),

  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", { method: "POST", body: { email, password } }),

  googleConfig: () => request<GoogleConfig>("/auth/google/config"),

  google: (idToken: string) =>
    request<TokenResponse>("/auth/google", { method: "POST", body: { idToken } }),

  refresh: (refreshToken: string) =>
    request<TokenResponse>("/auth/refresh", { method: "POST", body: { refreshToken } }),

  logout: (refreshToken: string) =>
    request<void>("/auth/logout", { method: "POST", body: { refreshToken } }),

  me: (accessToken: string) => request<UserResponse>("/auth/me", { accessToken }),

  changePassword: (accessToken: string, currentPassword: string, newPassword: string) =>
    request<void>("/auth/change-password", {
      method: "POST",
      accessToken,
      body: { currentPassword, newPassword },
    }),

  requestPasswordReset: (email: string) =>
    request<void>("/auth/password-reset/request", { method: "POST", body: { email } }),

  confirmPasswordReset: (token: string, newPassword: string) =>
    request<void>("/auth/password-reset/confirm", {
      method: "POST",
      body: { token, newPassword },
    }),
};

export const membersApi = {
  getMyProfile: (accessToken: string) =>
    request<MemberResponse>("/members/me", { accessToken }),

  createMyProfile: (accessToken: string, input: MemberProfileInput) =>
    request<MemberResponse>("/members", { method: "POST", accessToken, body: input }),

  updateMyProfile: (accessToken: string, input: Partial<MemberProfileInput>) =>
    request<MemberResponse>("/members/me", { method: "PATCH", accessToken, body: input }),
};

export const kycApi = {
  list: (accessToken: string, memberId: string) =>
    request<KycDocumentResponse[]>(`/members/${memberId}/kyc-documents`, { accessToken }),

  upload: async (
    accessToken: string,
    memberId: string,
    type: KycDocumentType,
    file: File,
  ): Promise<KycDocumentResponse> => {
    const form = new FormData();
    form.append("type", type);
    form.append("file", file);

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/members/${memberId}/kyc-documents`, {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
        body: form,
      });
    } catch {
      throw new ApiError(0, "NETWORK_ERROR", "Could not reach the server. Is the API running?");
    }
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) await parseError(response, data);
    return data as KycDocumentResponse;
  },

  /** Download a document's bytes (authenticated) as a Blob for the browser to open/save. */
  download: async (accessToken: string, memberId: string, documentId: number): Promise<Blob> => {
    let response: Response;
    try {
      response = await fetch(
        `${API_BASE_URL}/members/${memberId}/kyc-documents/${documentId}/content`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
    } catch {
      throw new ApiError(0, "NETWORK_ERROR", "Could not reach the server. Is the API running?");
    }
    if (!response.ok) {
      const text = await response.text();
      await parseError(response, text ? JSON.parse(text) : null);
    }
    return response.blob();
  },
};

// --- Accounts & ledger (milestones 3-4) ---

export type AccountType = "SAVINGS" | "SHARES" | "LOAN";
export type AccountStatus = "ACTIVE" | "FROZEN" | "CLOSED";
export type LedgerDirection = "DEBIT" | "CREDIT";
export type TransferType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "TRANSFER"
  | "LOAN_DISBURSEMENT"
  | "REPAYMENT"
  | "REVERSAL";

/** The account types a member may open for themselves. */
export const OPENABLE_ACCOUNT_TYPES = ["SAVINGS", "SHARES"] as const;

export interface AccountResponse {
  id: number;
  publicId: string;
  accountNo: string;
  type: AccountType;
  currency: string;
  balance: number;
  status: AccountStatus;
  createdAt: string;
}

export interface StatementLine {
  reference: string;
  type: TransferType;
  direction: LedgerDirection;
  amount: number;
  balanceAfter: number;
  narration: string | null;
  postedAt: string;
}

export interface TransactionReceipt {
  reference: string;
  type: TransferType;
  amount: number;
  balance: number;
  postedAt: string;
}

/** A line of the member's combined transaction history, labelled with its account. */
export interface TransactionLine {
  accountNo: string;
  accountType: AccountType;
  reference: string;
  type: TransferType;
  direction: LedgerDirection;
  amount: number;
  balanceAfter: number;
  narration: string | null;
  postedAt: string;
}

export interface TransferInput {
  toAccountNo: string;
  amount: number;
  narration?: string | null;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export const accountsApi = {
  list: (accessToken: string) =>
    request<PageResponse<AccountResponse>>("/accounts", { accessToken }),

  open: (accessToken: string, type: (typeof OPENABLE_ACCOUNT_TYPES)[number]) =>
    request<AccountResponse>("/accounts", { method: "POST", accessToken, body: { type } }),

  get: (accessToken: string, id: string) =>
    request<AccountResponse>(`/accounts/${id}`, { accessToken }),

  statement: (accessToken: string, id: string, page = 0, size = 20) =>
    request<PageResponse<StatementLine>>(`/accounts/${id}/statement?page=${page}&size=${size}`, {
      accessToken,
    }),

  transactions: (accessToken: string, page = 0, size = 20) =>
    request<PageResponse<TransactionLine>>(`/accounts/transactions?page=${page}&size=${size}`, {
      accessToken,
    }),

  transfer: (accessToken: string, id: string, input: TransferInput, idempotencyKey: string) =>
    request<TransactionReceipt>(`/accounts/${id}/transfer`, {
      method: "POST",
      accessToken,
      body: input,
      idempotencyKey,
    }),
};

// --- Loans (milestone 5) ---

export type LoanStatus =
  | "APPLIED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "DISBURSED"
  | "CLOSED";
export type InstallmentStatus = "PENDING" | "PARTIAL" | "PAID";

export interface LoanInstallment {
  installmentNo: number;
  dueDate: string;
  principalDue: number;
  interestDue: number;
  principalPaid: number;
  interestPaid: number;
  status: InstallmentStatus;
}

export interface LoanResponse {
  id: number;
  publicId: string;
  loanNo: string;
  memberId: number;
  accountId: number | null;
  principal: number;
  annualRatePercent: number;
  termMonths: number;
  interestMethod: string;
  purpose: string | null;
  status: LoanStatus;
  totalInterest: number;
  outstandingPrincipal: number;
  outstandingInterest: number;
  totalOutstanding: number;
  rejectionReason: string | null;
  disbursedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  schedule: LoanInstallment[];
}

export interface ApplyLoanInput {
  principal: number;
  termMonths: number;
  purpose?: string | null;
}

export const loansApi = {
  listMine: (accessToken: string, page = 0, size = 50) =>
    request<PageResponse<LoanResponse>>(`/loans?page=${page}&size=${size}`, { accessToken }),

  get: (accessToken: string, id: string) =>
    request<LoanResponse>(`/loans/${id}`, { accessToken }),

  apply: (accessToken: string, input: ApplyLoanInput) =>
    request<LoanResponse>("/loans", { method: "POST", accessToken, body: input }),

  cancel: (accessToken: string, id: string) =>
    request<LoanResponse>(`/loans/${id}/cancel`, { method: "POST", accessToken }),

  repay: (accessToken: string, id: string, amount: number, idempotencyKey: string) =>
    request<LoanResponse>(`/loans/${id}/repay`, {
      method: "POST",
      accessToken,
      body: { amount },
      idempotencyKey,
    }),
};

// --- Withdrawals (request & approval workflow) ---

export type WithdrawalStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface WithdrawalResponse {
  id: number;
  requestNo: string;
  memberId: number;
  accountId: number;
  accountNo: string | null;
  amount: number;
  narration: string | null;
  status: WithdrawalStatus;
  autoApproved: boolean;
  transferReference: string | null;
  rejectionReason: string | null;
  decidedBy: number | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface CreateWithdrawalInput {
  accountPublicId: string;
  amount: number;
  narration?: string | null;
}

export const withdrawalsApi = {
  listMine: (accessToken: string, page = 0, size = 50) =>
    request<PageResponse<WithdrawalResponse>>(`/withdrawals?page=${page}&size=${size}`, {
      accessToken,
    }),

  request: (accessToken: string, input: CreateWithdrawalInput, idempotencyKey: string) =>
    request<WithdrawalResponse>("/withdrawals", {
      method: "POST",
      accessToken,
      body: input,
      idempotencyKey,
    }),

  cancel: (accessToken: string, id: number) =>
    request<WithdrawalResponse>(`/withdrawals/${id}/cancel`, { method: "POST", accessToken }),
};

// --- Funding (payment-gateway top-ups) ---

export type GatewayName = "PAYSTACK" | "FLUTTERWAVE" | "MONNIFY";
export type FundingStatus = "PENDING" | "SUCCESS" | "FAILED";

export interface SettingFlags {
  fundingEnabled: boolean;
  activeGateway: string;
  withdrawalApprovalRequired: boolean;
}

export interface FundingInitResponse {
  reference: string;
  gateway: GatewayName;
  authorizationUrl: string;
}

export interface FundingResponse {
  id: number;
  reference: string;
  gateway: GatewayName;
  accountId: number;
  amount: number;
  status: FundingStatus;
  transferReference: string | null;
  paidAt: string | null;
  createdAt: string;
}

export const fundingApi = {
  flags: (accessToken: string) => request<SettingFlags>("/settings/flags", { accessToken }),

  initialize: (accessToken: string, accountPublicId: string, amount: number) =>
    request<FundingInitResponse>("/payments/fund", {
      method: "POST",
      accessToken,
      body: { accountPublicId, amount },
    }),

  listMine: (accessToken: string, page = 0, size = 50) =>
    request<PageResponse<FundingResponse>>(`/payments?page=${page}&size=${size}`, { accessToken }),
};

// --- Notifications (in-app feed) ---

export type NotificationCategory =
  | "SYSTEM"
  | "ANNOUNCEMENT"
  | "ACCOUNT"
  | "TRANSACTION"
  | "LOAN";

export interface NotificationResponse {
  id: number;
  title: string;
  body: string;
  category: NotificationCategory;
  read: boolean;
  createdAt: string;
}

export interface UnreadCountResponse {
  unread: number;
}

export interface WebPushConfig {
  enabled: boolean;
  publicKey: string | null;
}

export const notificationsApi = {
  list: (accessToken: string, page = 0, size = 50) =>
    request<PageResponse<NotificationResponse>>(`/notifications?page=${page}&size=${size}`, {
      accessToken,
    }),

  unreadCount: (accessToken: string) =>
    request<UnreadCountResponse>("/notifications/unread-count", { accessToken }),

  markRead: (accessToken: string, id: number) =>
    request<NotificationResponse>(`/notifications/${id}/read`, { method: "POST", accessToken }),

  markAllRead: (accessToken: string) =>
    request<void>("/notifications/read-all", { method: "POST", accessToken }),

  pushConfig: (accessToken: string) =>
    request<WebPushConfig>("/notifications/push/config", { accessToken }),

  registerPushToken: (accessToken: string, token: string) =>
    request<void>("/notifications/push-tokens", {
      method: "POST",
      accessToken,
      body: { platform: "WEB", token },
    }),

  unregisterPushToken: (accessToken: string, token: string) =>
    request<void>(`/notifications/push-tokens?token=${encodeURIComponent(token)}`, {
      method: "DELETE",
      accessToken,
    }),
};
