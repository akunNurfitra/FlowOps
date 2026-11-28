import { beforeEach, describe, expect, it, vi } from "vitest";
import { invalidateAuthSession } from "@/lib/auth-session";
import { apiFetch } from "@/lib/api";

describe("apiFetch", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.cookie = "XSRF-TOKEN=csrf-token; path=/";
  });

  it("shares identical in-flight GETs without caching completed responses", async () => {
    const response = {
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({ data: { id: 8 } }),
    };
    let resolveFetch!: (value: typeof response) => void;
    const pendingFetch = new Promise<typeof response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.fn().mockReturnValue(pendingFetch);
    vi.stubGlobal("fetch", fetchMock);

    const first = apiFetch<{ id: number }>("/requests/8");
    const second = apiFetch<{ id: number }>("/requests/8");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveFetch(response);
    await expect(Promise.all([first, second])).resolves.toEqual([
      { data: { id: 8 } },
      { data: { id: 8 } },
    ]);

    await apiFetch<{ id: number }>("/requests/8");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps different GET URLs and abortable GETs independent", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await Promise.all([
      apiFetch("/requests?page=1"),
      apiFetch("/requests?page=2"),
      apiFetch("/requests?page=3", {
        signal: new AbortController().signal,
      }),
      apiFetch("/requests?page=3", {
        signal: new AbortController().signal,
      }),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("does not share an in-flight GET across auth session revisions", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = apiFetch("/requests");
    invalidateAuthSession();
    const second = apiFetch("/requests");

    await Promise.all([first, second]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("allows a failed GET to be retried", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("network error"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { id: 8 } }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch("/requests/8")).rejects.toThrow("network error");
    await expect(apiFetch("/requests/8")).resolves.toEqual({
      data: { id: 8 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("sends FormData with credentials and lets the browser set the multipart boundary", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { id: 8 } }),
      });
    vi.stubGlobal("fetch", fetchMock);
    const body = new FormData();
    body.append("field_key", "invoice");
    body.append("file", new File(["sample"], "invoice.pdf", { type: "application/pdf" }));

    await expect(
      apiFetch<{ id: number }>("/requests/2/attachments", {
        method: "POST",
        body,
      }),
    ).resolves.toEqual({ data: { id: 8 } });

    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(init.credentials).toBe("include");
    expect(headers.get("Content-Type")).toBeNull();
    expect(headers.get("X-XSRF-TOKEN")).toBe("csrf-token");
    expect(init.body).toBe(body);
  });
});
