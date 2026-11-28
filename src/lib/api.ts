"use client";

import type { ApiError, ApiEnvelope } from "@/lib/types";
import {
  getAuthSessionRevision,
  invalidateAuthSession,
} from "@/lib/auth-session";

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "/api/v1";
const inFlightGetRequests = new Map<string, Promise<ApiEnvelope<unknown>>>();

function getInFlightGetRequestKey(url: string, headers: Headers): string {
  const normalizedHeaders = Array.from(headers.entries()).sort(([left], [right]) =>
    left.localeCompare(right),
  );

  return JSON.stringify([
    getAuthSessionRevision(),
    url,
    normalizedHeaders,
  ]);
}

export async function getCsrfCookie(): Promise<void> {
  const response = await fetch("/sanctum/csrf-cookie", {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Token keamanan sesi tidak dapat disiapkan.");
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  const method = (init.method || (init.body ? "POST" : "GET")).toUpperCase();
  const mutating = !["GET", "HEAD", "OPTIONS"].includes(method);

  if (mutating) {
    await getCsrfCookie();
  }

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("X-Requested-With", "XMLHttpRequest");
  const isFormData =
    typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (mutating && typeof document !== "undefined") {
    const cookie = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith("XSRF-TOKEN="));
    const token = cookie?.slice("XSRF-TOKEN=".length);
    if (!token) {
      throw new Error("Token CSRF tidak tersedia. Periksa konfigurasi Sanctum/proxy.");
    }
    headers.set("X-XSRF-TOKEN", decodeURIComponent(token));
  }

  const url = `${apiBaseUrl}${path}`;
  const requestInit: RequestInit = {
    ...init,
    method,
    credentials: "include",
    headers,
  };
  const executeRequest = async (): Promise<ApiEnvelope<T>> => {
    const response = await fetch(url, requestInit);

    if (response.status === 401) {
      invalidateAuthSession();
    }
    if (path === "/auth/logout" && response.ok) {
      invalidateAuthSession();
    }

    if (response.status === 204) {
      return { data: undefined as T };
    }

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const error: ApiError = {
        status: response.status,
        message:
          typeof payload?.message === "string"
            ? payload.message
            : "Permintaan tidak dapat diproses.",
        code: payload?.code,
        errors: payload?.errors,
        request_id: payload?.request_id,
      };
      throw error;
    }

    return payload as ApiEnvelope<T>;
  };

  const hasCustomFetchOptions = [
    init.cache,
    init.integrity,
    init.keepalive,
    init.mode,
    init.redirect,
    init.referrer,
    init.referrerPolicy,
  ].some((option) => option !== undefined);

  if (
    method !== "GET" ||
    init.signal ||
    init.body !== undefined ||
    hasCustomFetchOptions
  ) {
    return executeRequest();
  }

  const requestKey = getInFlightGetRequestKey(url, headers);
  const existingRequest = inFlightGetRequests.get(requestKey);
  if (existingRequest) {
    return existingRequest as Promise<ApiEnvelope<T>>;
  }

  const request = executeRequest();
  inFlightGetRequests.set(requestKey, request);

  try {
    return await request;
  } finally {
    if (inFlightGetRequests.get(requestKey) === request) {
      inFlightGetRequests.delete(requestKey);
    }
  }
}

export function connectNotificationStream(
  onNotification: () => void,
): EventSource | null {
  if (typeof window === "undefined" || typeof EventSource === "undefined") {
    return null;
  }

  const stream = new EventSource(`${apiBaseUrl}/notifications/stream`, {
    withCredentials: true,
  });
  stream.addEventListener("notification.created", () => {
    onNotification();
  });
  return stream;
}

export function isApiError(error: unknown): error is ApiError {
  return Boolean(
    error &&
      typeof error === "object" &&
      "status" in error &&
      typeof (error as ApiError).status === "number",
  );
}
