import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotificationsPage from "@/app/notifications/page";
import { apiFetch } from "@/lib/api";
import type { NotificationItem } from "@/lib/types";

vi.mock("@/components/ui/AppShell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  isApiError: (error: unknown) =>
    Boolean(error && typeof error === "object" && "status" in error),
}));

const notification: NotificationItem = {
  id: 21,
  type: "request_submitted",
  title: "Permintaan baru",
  message: "Permintaan FO-2026-000104 menunggu persetujuan.",
  data: null,
  read_at: null,
  created_at: "2026-11-25T10:00:00Z",
};

describe("NotificationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows unread notifications and marks all as read", async () => {
    vi.mocked(apiFetch)
      .mockResolvedValueOnce({
        data: [notification],
        meta: { current_page: 1, per_page: 15, total: 1, last_page: 1 },
      })
      .mockResolvedValueOnce({ data: { count: 1 } })
      .mockResolvedValueOnce({ data: { updated: true } })
      .mockResolvedValueOnce({
        data: [{ ...notification, read_at: "2026-11-25T10:05:00Z" }],
        meta: { current_page: 1, per_page: 15, total: 1, last_page: 1 },
      })
      .mockResolvedValueOnce({ data: { count: 0 } });

    const user = userEvent.setup();
    render(<NotificationsPage />);

    expect(await screen.findByText("Permintaan baru")).toBeInTheDocument();
    expect(screen.getByText("1 belum dibaca")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tandai semua dibaca" }));

    expect(await screen.findByText("0 belum dibaca")).toBeInTheDocument();
    expect(await screen.findByText("Sudah dibaca")).toBeInTheDocument();
  });
});
