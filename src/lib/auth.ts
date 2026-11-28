"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, isApiError } from "@/lib/api";
import type { Profile } from "@/lib/types";
import {
  getAuthSessionRevision,
  getAuthSessionSnapshot,
  setAuthenticatedProfile,
  setAuthSessionError,
  setAuthSessionLoading,
  subscribeToAuthSession,
} from "@/lib/auth-session";

let authRequest: { revision: number; promise: Promise<void> } | null = null;

function ensureAuthSession(): Promise<void> {
  const snapshot = getAuthSessionSnapshot();
  if (
    snapshot.status === "authenticated" ||
    snapshot.status === "unauthenticated"
  ) {
    return Promise.resolve();
  }

  const revision = getAuthSessionRevision();
  if (authRequest?.revision === revision) {
    return authRequest.promise;
  }

  setAuthSessionLoading(revision);
  const promise = apiFetch<Profile>("/auth/me")
    .then((response) => {
      setAuthenticatedProfile(response.data, revision);
    })
    .catch((error: unknown) => {
      if (isApiError(error) && error.status === 401) return;
      setAuthSessionError(error, revision);
    })
    .finally(() => {
      if (authRequest?.promise === promise) {
        authRequest = null;
      }
    });

  authRequest = { revision, promise };
  return promise;
}

export function useAuthGuard() {
  const router = useRouter();
  const session = useSyncExternalStore(
    subscribeToAuthSession,
    getAuthSessionSnapshot,
    getAuthSessionSnapshot,
  );

  useEffect(() => {
    void ensureAuthSession();
  }, []);

  useEffect(() => {
    if (session.status === "unauthenticated") {
      router.replace("/login");
    }
  }, [router, session.status]);

  return {
    profile: session.profile,
    loading: session.status === "unknown" || session.status === "loading",
    unauthorized: session.status === "unauthenticated",
    error: session.error,
  };
}
