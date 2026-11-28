import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";
import {
  getAuthSessionSnapshot,
  resetAuthSession,
  setAuthenticatedProfile,
  getAuthSessionRevision,
} from "@/lib/auth-session";
import { useAuthGuard } from "@/lib/auth";

const replace = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

const profile = {
  id: 7,
  name: "Test User",
  email: "test@example.com",
  must_change_password: false,
  roles: ["member"],
  permissions: ["requests.view-own"],
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("useAuthGuard", () => {
  beforeEach(() => {
    resetAuthSession();
    replace.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetAuthSession();
  });

  it("shares an in-flight session check and reuses the verified profile", async () => {
    let resolveRequest!: (response: Response) => void;
    const pendingResponse = new Promise<Response>((resolve) => {
      resolveRequest = resolve;
    });
    const fetchMock = vi.fn(() => pendingResponse);
    vi.stubGlobal("fetch", fetchMock);

    const first = renderHook(() => useAuthGuard());
    const second = renderHook(() => useAuthGuard());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/auth/me",
      expect.objectContaining({ credentials: "include" }),
    );

    await act(async () => {
      resolveRequest(jsonResponse({ data: profile }));
      await pendingResponse;
    });

    await waitFor(() => {
      expect(first.result.current.profile).toEqual(profile);
      expect(second.result.current.profile).toEqual(profile);
    });

    first.unmount();
    second.unmount();

    const nextPage = renderHook(() => useAuthGuard());
    expect(nextPage.result.current.profile).toEqual(profile);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clears cached authentication and redirects after a protected API returns 401", async () => {
    setAuthenticatedProfile(profile, getAuthSessionRevision());
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: "Unauthenticated." }, 401));
    vi.stubGlobal("fetch", fetchMock);

    const guard = renderHook(() => useAuthGuard());

    await expect(apiFetch("/requests")).rejects.toMatchObject({ status: 401 });

    await waitFor(() => {
      expect(guard.result.current.unauthorized).toBe(true);
      expect(replace).toHaveBeenCalledWith("/login");
    });
    expect(getAuthSessionSnapshot().profile).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not restore a profile from a session check invalidated by a later 401", async () => {
    let resolveSessionCheck!: (response: Response) => void;
    const pendingSessionCheck = new Promise<Response>((resolve) => {
      resolveSessionCheck = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(pendingSessionCheck)
      .mockResolvedValueOnce(jsonResponse({ message: "Unauthenticated." }, 401));
    vi.stubGlobal("fetch", fetchMock);

    const guard = renderHook(() => useAuthGuard());
    await expect(apiFetch("/requests")).rejects.toMatchObject({ status: 401 });

    await act(async () => {
      resolveSessionCheck(jsonResponse({ data: profile }));
      await pendingSessionCheck;
    });

    await waitFor(() => {
      expect(guard.result.current.unauthorized).toBe(true);
      expect(replace).toHaveBeenCalledWith("/login");
    });
    expect(getAuthSessionSnapshot().profile).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("clears the shared profile after a successful logout", async () => {
    document.cookie = "XSRF-TOKEN=csrf-token; path=/";
    setAuthenticatedProfile(profile, getAuthSessionRevision());
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    ).resolves.toEqual({ data: undefined });

    expect(getAuthSessionSnapshot().status).toBe("unauthenticated");
    expect(getAuthSessionSnapshot().profile).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
