import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "@/app/dashboard/page";
import { apiFetch } from "@/lib/api";
import type { DashboardActivityItem, DashboardSummary, Profile } from "@/lib/types";

let mockProfile: Profile | null = {
  id: 12,
  name: "Budi Santoso",
  email: "budi@flowops.test",
  must_change_password: false,
  roles: ["requester"],
  permissions: [
    "dashboard.view",
    "dashboard.activity.view",
    "requests.view-own",
    "requests.create",
  ],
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

const summaryPayload: DashboardSummary = {
  unread_notifications: 3,
  requester: {
    draft: 1,
    pending_approval: 2,
    revision_required: 1,
    completed: 4,
    rejected: 0,
    cancelled: 0,
    total: 8,
  },
  approver: null,
  admin: null,
  auditor: null,
};

const activityPayload: DashboardActivityItem[] = [
  {
    id: "audit-1",
    type: "request.submitted",
    title: "Permintaan diajukan",
    detail: "request #104",
    actor: { id: 12, name: "Budi Santoso" },
    resource_type: "request",
    resource_id: 104,
    created_at: "2026-11-26T01:00:00Z",
  },
];

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProfile = {
      id: 12,
      name: "Budi Santoso",
      email: "budi@flowops.test",
      must_change_password: false,
      roles: ["requester"],
      permissions: [
        "dashboard.view",
        "dashboard.activity.view",
        "requests.view-own",
        "requests.create",
      ],
    };
  });

  it("renders permission-scoped summary cards and recent activity", async () => {
    vi.mocked(apiFetch)
      .mockResolvedValueOnce({ data: summaryPayload })
      .mockResolvedValueOnce({ data: activityPayload });

    render(<DashboardPage />);

    expect(await screen.findByText("Halo, Budi Santoso")).toBeInTheDocument();
    expect(await screen.findByText("Permintaan diajukan")).toBeInTheDocument();
    expect(screen.getByText("Notifikasi belum dibaca")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Menunggu Persetujuan")).toBeInTheDocument();
    expect(screen.queryByText("Ringkasan Administrasi")).not.toBeInTheDocument();
  });

  it("shows access alert when dashboard.view permission is missing", async () => {
    mockProfile = {
      id: 99,
      name: "Auditor",
      email: "auditor@flowops.test",
      must_change_password: false,
      roles: ["auditor"],
      permissions: [],
    };

    render(<DashboardPage />);

    expect(
      await screen.findByText("Akun Anda tidak memiliki izin untuk membuka ringkasan dashboard."),
    ).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });
});
