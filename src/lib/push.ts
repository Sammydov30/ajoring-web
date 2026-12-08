// Web Push (VAPID) client. Everything here is a no-op until the server reports
// web push enabled with a public key, so in the sandbox the UI simply never
// offers it. The service worker lives at /sw.js (served from public/).

import { notificationsApi, type WebPushConfig } from "./api";

export type PushState = "unsupported" | "disabled" | "default" | "denied" | "subscribed";

type AuthFetch = <T>(fn: (accessToken: string) => Promise<T>) => Promise<T>;

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function urlBase64ToArrayBuffer(base64: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return buffer;
}

export async function currentPushState(config: WebPushConfig): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (!config.enabled || !config.publicKey) return "disabled";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (sub && Notification.permission === "granted") return "subscribed";
  return "default";
}

export async function enablePush(config: WebPushConfig, authFetch: AuthFetch): Promise<PushState> {
  if (!pushSupported() || !config.enabled || !config.publicKey) return "disabled";

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "default";

  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToArrayBuffer(config.publicKey),
    });
  }
  await authFetch((t) => notificationsApi.registerPushToken(t, JSON.stringify(sub)));
  return "subscribed";
}

export async function disablePush(authFetch: AuthFetch): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (!sub) return;
  const json = JSON.stringify(sub);
  await sub.unsubscribe();
  try {
    await authFetch((t) => notificationsApi.unregisterPushToken(t, json));
  } catch {
    /* the local subscription is gone regardless */
  }
}
