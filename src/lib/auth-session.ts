import type { Profile } from "@/lib/types";

export type AuthSessionSnapshot = {
  status:
    | "unknown"
    | "loading"
    | "authenticated"
    | "unauthenticated"
    | "error";
  profile: Profile | null;
  error: unknown;
};

const initialSnapshot: AuthSessionSnapshot = {
  status: "unknown",
  profile: null,
  error: null,
};

let snapshot = initialSnapshot;
let revision = 0;
const listeners = new Set<() => void>();

function publish(nextSnapshot: AuthSessionSnapshot): void {
  if (
    snapshot.status === nextSnapshot.status &&
    snapshot.profile === nextSnapshot.profile &&
    snapshot.error === nextSnapshot.error
  ) {
    return;
  }

  snapshot = nextSnapshot;
  listeners.forEach((listener) => listener());
}

export function getAuthSessionSnapshot(): AuthSessionSnapshot {
  return snapshot;
}

export function getAuthSessionRevision(): number {
  return revision;
}

export function subscribeToAuthSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAuthSessionLoading(expectedRevision: number): void {
  if (revision !== expectedRevision) return;
  publish({ status: "loading", profile: null, error: null });
}

export function setAuthenticatedProfile(
  profile: Profile,
  expectedRevision: number,
): void {
  if (revision !== expectedRevision) return;
  publish({ status: "authenticated", profile, error: null });
}

export function setAuthSessionError(
  error: unknown,
  expectedRevision: number,
): void {
  if (revision !== expectedRevision) return;
  publish({ status: "error", profile: null, error });
}

export function invalidateAuthSession(): void {
  revision += 1;
  publish({ status: "unauthenticated", profile: null, error: null });
}

export function resetAuthSession(): void {
  revision += 1;
  publish(initialSnapshot);
}
