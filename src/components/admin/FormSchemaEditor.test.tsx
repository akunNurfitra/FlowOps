import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FormSchemaEditor } from "@/components/admin/FormSchemaEditor";
import type { FormSchema } from "@/lib/types";

describe("FormSchemaEditor", () => {
  it("adds a field and exposes only schema properties supported by the editor", () => {
    const schema: FormSchema = { version: 1, fields: [] };
    const onChange = vi.fn();

    render(<FormSchemaEditor value={schema} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah field" }));

    expect(onChange).toHaveBeenCalledWith({
      version: 1,
      fields: [
        {
          key: "field_1",
          label: "Field 1",
          type: "text",
          required: false,
        },
      ],
    });
    expect(screen.queryByLabelText(/teks bantuan/i)).not.toBeInTheDocument();
  });
});
