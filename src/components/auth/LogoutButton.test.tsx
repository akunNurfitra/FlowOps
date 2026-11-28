import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { apiFetch, isApiError } from "@/lib/api";
import { LogoutButton } from "@/components/auth/LogoutButton";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  isApiError: vi.fn((error: unknown) => error instanceof Error),
}));

describe("LogoutButton", () => {
  it("submits logout and disables the button while the request is pending", async () => {
    let resolveRequest!: () => void;
    vi.mocked(apiFetch).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = () => resolve({ data: undefined });
      }),
    );

    render(<LogoutButton />);
    const button = screen.getByRole("button", { name: "Keluar" });

    fireEvent.click(button);

    expect(apiFetch).toHaveBeenCalledWith("/auth/logout", { method: "POST" });
    expect(button).toBeDisabled();

    resolveRequest();

    await waitFor(() => expect(button).toBeEnabled());
  });

  it("shows a visible error if logout fails", async () => {
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error("network failure"));
    vi.mocked(isApiError).mockReturnValueOnce(false);

    render(<LogoutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tidak dapat keluar. Periksa koneksi lalu coba lagi.",
    );
  });
});
