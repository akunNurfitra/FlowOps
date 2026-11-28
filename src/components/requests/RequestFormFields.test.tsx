import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RequestFormFields } from "@/components/requests/RequestFormFields";
import { apiFetch } from "@/lib/api";
import type { RequestAttachmentRecord, FormSchema } from "@/lib/types";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  isApiError: (error: unknown) =>
    Boolean(error && typeof error === "object" && "status" in error),
}));

const schema: FormSchema = {
  version: 1,
  fields: [
    {
      key: "invoice",
      label: "Invoice",
      type: "file",
      required: true,
    },
  ],
};

const attachment: RequestAttachmentRecord = {
  id: 42,
  cycle_number: 1,
  original_name: "invoice.pdf",
  mime_type: "application/pdf",
  file_size: 100,
  description: null,
  field_key: "invoice",
  created_at: "2026-11-26T00:00:00Z",
  download_url: "/api/v1/attachments/42/download",
};

describe("RequestFormFields file field", () => {
  it("uploads a field attachment and returns its cycle-scoped ID", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({ data: attachment });
    const onChange = vi.fn();
    const onAttachmentChange = vi.fn();
    const user = userEvent.setup();

    render(
      <RequestFormFields
        schema={schema}
        values={{}}
        onChange={onChange}
        requestId={7}
        cycleNumber={1}
        onAttachmentChange={onAttachmentChange}
      />,
    );
    await user.upload(
      screen.getByLabelText(/Invoice/),
      new File(["sample"], "invoice.pdf", { type: "application/pdf" }),
    );

    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledOnce();
    });
    const [path, init] = vi.mocked(apiFetch).mock.calls[0];
    expect(path).toBe("/requests/7/attachments");
    expect(init?.body).toBeInstanceOf(FormData);
    expect((init?.body as FormData).get("field_key")).toBe("invoice");
    expect(onChange).toHaveBeenCalledWith("invoice", 42);
    expect(onAttachmentChange).toHaveBeenCalledWith(attachment, "invoice");
  });
});
