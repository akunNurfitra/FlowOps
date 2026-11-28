import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DecisionPanel } from "@/components/approvals/DecisionPanel";
import { apiFetch } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(() => new Promise(() => undefined)),
  isApiError: (error: unknown) =>
    Boolean(error && typeof error === "object" && "status" in error),
}));

describe("DecisionPanel", () => {
  it("requires comment for reject", async () => {
    const user = userEvent.setup();
    render(<DecisionPanel approvalId={501} onRefresh={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Tolak" }));
    await user.click(screen.getByRole("button", { name: "Kirim keputusan" }));
    expect(screen.getByText("Alasan atau catatan revisi wajib diisi.")).toBeInTheDocument();
  });

  it("requires comment for request revision", async () => {
    const user = userEvent.setup();
    render(<DecisionPanel approvalId={501} onRefresh={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Revisi" }));
    await user.click(screen.getByRole("button", { name: "Kirim keputusan" }));
    expect(screen.getByText("Alasan atau catatan revisi wajib diisi.")).toBeInTheDocument();
  });

  it("prevents a second submission while submit is in progress", async () => {
    const user = userEvent.setup();
    render(<DecisionPanel approvalId={501} onRefresh={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Setujui" }));
    const submit = screen.getByRole("button", { name: "Kirim keputusan" });
    await user.click(submit);
    expect(submit).toBeDisabled();
  });

  it("refreshes and explains stale status on 409", async () => {
    vi.mocked(apiFetch).mockRejectedValueOnce({
      status: 409,
      message: "Status berubah",
    });
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    render(<DecisionPanel approvalId={501} onRefresh={onRefresh} />);

    await user.click(screen.getByRole("button", { name: "Setujui" }));
    await user.click(screen.getByRole("button", { name: "Kirim keputusan" }));

    expect(
      await screen.findByText("Status tugas telah berubah. Data akan diperbarui."),
    ).toBeInTheDocument();
    expect(onRefresh).toHaveBeenCalled();
  });
});
