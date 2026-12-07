import { ApiError } from "./api";

/**
 * Normalizes any thrown value into a top-level message and per-field errors,
 * so every form handles failures the same way.
 */
export function toFormError(err: unknown): { message: string; fields: Record<string, string> } {
  if (err instanceof ApiError) {
    return {
      message: err.detail || "Something went wrong. Please try again.",
      fields: err.errors ?? {},
    };
  }
  return { message: "Something went wrong. Please try again.", fields: {} };
}
