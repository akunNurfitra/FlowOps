import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AuditLogsPage from "@/app/admin/audit-logs/page";
import { apiFetch } from "@/lib/api";
import type { AuditLogEntry, Profile } from "@/lib/types";

let mockProfile: Profile | null = {
  id: 1,
  name: "Admin Demo",
  email: "admin@flowops.test",
  must_change_password: false,
  roles: ["admin"],
  permissions: ["audit.view"],
};

vi.mock("@/components/ui/AppShell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
  useCurrentProfile: () => mockProfile,
}));

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  isApiError: (error: unknown) =>
    Boolean(error && typeof error === "object" && "status" in error),
}));

const sampleLog: AuditLogEntry = {
  id: 91,
  actor: { id: 1, name: "Admin Demo" },
  action: "workflow.version.published",
  target: { resource_type: "workflow_version", resource_id: 7 },
  result: "success",
  old_values: { status: "draft" },
  new_values: { status: "published" },
  metadata: { workflow_id: 2 },
  request_id: null,
  correlation_id: "req_01TEST",
  ip_address: "127.0.0.1",
  created_at: "2026-11-26T02:00:00Z",
};

describe("AuditLogsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProfile = {
      id: 1,
      name: "Admin Demo",
      email: "admin@flowops.test",
      must_change_password: false,
      roles: ["admin"],
      permissions: ["audit.view"],
    };
  });

  it("renders audit log rows and opens metadata detail dialog", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      data: [sampleLog],
      meta: { current_page: 1, per_page: 15, total: 1, last_page: 1 },
    });

    const user = userEvent.setup();
    render(<AuditLogsPage />);

    const actions = await screen.findAllByText("workflow.version.published");
    expect(actions.length).toBeGreaterThan(0);

    const detailButtons = screen.getAllByRole("button", { name: "Detail" });
    await user.click(detailButtons[0]);

    expect(
      await screen.findByText("Detail Audit: workflow.version.published"),
    ).toBeInTheDocument();
  });

  it("denies access without audit.view permission", async () => {
    mockProfile = {
      id: 2,
      name: "Requester",
      email: "req@flowops.test",
      must_change_password: false,
      roles: ["requester"],
      permissions: ["requests.view-own"],
    };

    render(<AuditLogsPage />);

    expect(
      await screen.findByText("Anda tidak memiliki izin untuk melihat audit log."),
    ).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });
});
