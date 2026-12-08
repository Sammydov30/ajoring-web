"use client";

// Google sign-in button using Google Identity Services. Renders nothing unless
// the backend reports Google sign-in enabled (so it's invisible in the sandbox
// until a client id is configured). On success it exchanges the Google ID token
// for our own session via the auth context, then calls onSuccess.

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth-context";
import { authApi } from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { Alert } from "@/components/ui";

const GIS_SRC = "https://accounts.google.com/gsi/client";

interface GoogleId {
  accounts: {
    id: {
      initialize: (config: { client_id: string; callback: (r: { credential: string }) => void }) => void;
      renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleId;
  }
}

function loadGis(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google")));
      return;
    }
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google"));
    document.head.appendChild(script);
  });
}

export function GoogleButton({ onSuccess }: { onSuccess: () => void }) {
  const { googleLogin } = useAuth();
  const { theme } = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const config = await authApi.googleConfig();
        if (!config.enabled || !config.clientId || !active) return;
        await loadGis();
        if (!active || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: config.clientId,
          callback: (response) => {
            void (async () => {
              try {
                await googleLogin(response.credential);
                onSuccess();
              } catch (err) {
                setError(toFormError(err).message);
              }
            })();
          },
        });
        window.google.accounts.id.renderButton(ref.current, {
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          width: 320,
          text: "continue_with",
          shape: "pill",
        });
        setEnabled(true);
      } catch {
        /* leave the button hidden if Google can't be reached */
      }
    })();
    return () => {
      active = false;
    };
    // theme intentionally omitted: re-rendering the button on theme flip
    // isn't worth re-initialising GIS; it picks up the theme on next mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleLogin, onSuccess]);

  if (!enabled) return null;

  return (
    <div className="space-y-3">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex items-center gap-3 text-xs font-medium text-muted">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <div ref={ref} className="flex justify-center" />
    </div>
  );
}
