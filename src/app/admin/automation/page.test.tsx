import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AutomationPage from "@/app/admin/automation/page";
import { apiFetch } from "@/lib/api";
import type { AutomationRule } from "@/lib/types";

vi.mock("@/components/ui/AppShell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
  useCurrentProfile: () => ({
    id: 1,
    name: "Automation Admin",
    email: "admin@example.test",
    roles: ["Admin"],
    permissions: [
      "automation.view",
      "automation.manage",
      "automation.executions.view",
    ],
  }),
}));

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  isApiError: (error: unknown) =>
    Boolean(error && typeof error === "object" && "status" in error),
}));

const emptyPage = {
  data: [],
  meta: { current_page: 1, per_page: 15, total: 0, last_page: 1 },
};

const createdRule: AutomationRule = {
  id: 5,
  name: "Audit completed requests",
  trigger_type: "request.completed",
  condition_config: null,
  action_config: {
    action_type: "log_audit",
    note: "Request completed.",
  },
  is_active: true,
  creator: { id: 1, name: "Automation Admin" },
  created_at: "2026-11-26T00:00:00Z",
  updated_at: "2026-11-26T00:00:00Z",
};

describe("AutomationPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates an allowlisted audit action using the documented payload", async () => {
    vi.mocked(apiFetch)
      .mockResolvedValueOnce(emptyPage)
      .mockResolvedValueOnce(emptyPage)
      .mockResolvedValueOnce({ data: createdRule })
      .mockResolvedValueOnce({ ...emptyPage, data: [createdRule], meta: { ...emptyPage.meta, total: 1 } });

    const user = userEvent.setup();
    render(<AutomationPage />);

    expect(await screen.findByText("Belum ada aturan")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Buat aturan" }));
    await user.type(screen.getByLabelText(/Nama aturan/), "Audit completed requests");
    await user.selectOptions(screen.getByLabelText(/Trigger/), "request.completed");
    await user.selectOptions(screen.getByLabelText(/Jenis aksi/), "log_audit");
    await user.type(screen.getByLabelText(/Catatan audit/), "Request completed.");
    await user.click(screen.getByRole("button", { name: "Simpan aturan" }));

    expect(await screen.findAllByText("Audit completed requests")).not.toHaveLength(0);
    const [, options] = vi.mocked(apiFetch).mock.calls[2];
    expect(options?.method).toBe("POST");
    expect(JSON.parse(String(options?.body))).toEqual({
      name: "Audit completed requests",
      trigger_type: "request.completed",
      condition_config: null,
      action_config: {
        action_type: "log_audit",
        note: "Request completed.",
      },
      is_active: true,
    });
  });
});
