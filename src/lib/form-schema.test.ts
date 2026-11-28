import { describe, expect, it } from "vitest";
import { validateFormSchema } from "@/lib/form-schema";
import type { FormSchema } from "@/lib/types";

describe("validateFormSchema", () => {
  it("reports duplicate field keys and select fields without options", () => {
    const schema: FormSchema = {
      version: 1,
      fields: [
        { key: "department", label: "Unit", type: "text" },
        { key: "department", label: "Unit lain", type: "select" },
      ],
    };

    expect(validateFormSchema(schema)).toEqual(
      expect.arrayContaining([
        "Field 2: key harus unik.",
        "Field 2: select harus memiliki minimal satu opsi.",
      ]),
    );
  });

  it("rejects duplicated option values and max_length on unsupported types", () => {
    const schema: FormSchema = {
      version: 1,
      fields: [
        {
          key: "type",
          label: "Tipe",
          type: "select",
          options: [
            { label: "A", value: "same" },
            { label: "B", value: "same" },
          ],
        },
        { key: "date", label: "Tanggal", type: "date", max_length: 10 },
        { key: "other", label: "Lainnya", type: "text", options: [] },
      ],
    };

    expect(validateFormSchema(schema)).toEqual(
      expect.arrayContaining([
        "Field 1: value setiap opsi select harus unik.",
        "Field 2: max_length untuk text/textarea harus antara 1 dan 100000.",
        "Field 3: opsi hanya berlaku untuk select.",
      ]),
    );
  });

  it("rejects text limits above the backend-enforced maximum", () => {
    const schema: FormSchema = {
      version: 1,
      fields: [
        { key: "reason", label: "Alasan", type: "textarea", max_length: 100001 },
      ],
    };

    expect(validateFormSchema(schema)).toContain(
      "Field 1: max_length untuk text/textarea harus antara 1 dan 100000.",
    );
  });
});
