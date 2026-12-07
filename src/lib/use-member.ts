"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, membersApi, type MemberResponse } from "./api";
import { useAuth } from "./auth-context";

interface MemberState {
  profile: MemberResponse | null;
  /** True once the first load has finished (whether or not a profile exists). */
  loaded: boolean;
  error: string | null;
  reload: () => Promise<void>;
  setProfile: (p: MemberResponse) => void;
}

const LOAD_ERROR = "Could not load your profile.";

/**
 * Loads the current user's member profile once. A 404 means "no profile yet"
 * and is reported as profile=null, not an error, so screens can prompt the user
 * to create one.
 */
export function useMemberProfile(): MemberState {
  const { authFetch } = useAuth();
  const [profile, setProfile] = useState<MemberResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetches the profile and returns it (null when none exists). No state
  // updates here, so it can be called from both the mount effect and reload.
  const fetchProfile = useCallback(async (): Promise<MemberResponse | null> => {
    try {
      return await authFetch((token) => membersApi.getMyProfile(token));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const p = await fetchProfile();
        if (active) {
          setProfile(p);
          setError(null);
        }
      } catch {
        if (active) setError(LOAD_ERROR);
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchProfile]);

  const reload = useCallback(async () => {
    try {
      setProfile(await fetchProfile());
      setError(null);
    } catch {
      setError(LOAD_ERROR);
    } finally {
      setLoaded(true);
    }
  }, [fetchProfile]);

  return { profile, loaded, error, reload, setProfile };
}
