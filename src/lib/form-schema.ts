import type { FormSchema } from "@/lib/types";

export function validateFormSchema(schema: FormSchema): string[] {
  const issues: string[] = [];
  const keys = new Set<string>();

  if (!Number.isInteger(schema.version) || schema.version < 1) {
    issues.push("Versi schema harus berupa bilangan bulat minimal 1.");
  }

  schema.fields.forEach((field, index) => {
    const position = index + 1;
    if (!field.key.trim()) issues.push(`Field ${position}: key wajib diisi.`);
    if (keys.has(field.key)) issues.push(`Field ${position}: key harus unik.`);
    keys.add(field.key);
    if (!field.label.trim()) issues.push(`Field ${position}: label wajib diisi.`);

    if (field.type === "select") {
      if (!field.options?.length) {
        issues.push(`Field ${position}: select harus memiliki minimal satu opsi.`);
      }

      const optionValues = new Set<string>();
      field.options?.forEach((option, optionIndex) => {
        if (!option.label.trim() || !option.value.trim()) {
          issues.push(
            `Field ${position}, opsi ${optionIndex + 1}: label dan value wajib diisi.`,
          );
        }
        if (optionValues.has(option.value)) {
          issues.push(
            `Field ${position}: value setiap opsi select harus unik.`,
          );
        }
        optionValues.add(option.value);
      });
    } else if (field.options !== undefined) {
      issues.push(`Field ${position}: opsi hanya berlaku untuk select.`);
    }

    if (
      field.max_length !== undefined &&
      (!Number.isInteger(field.max_length) ||
        field.max_length < 1 ||
        field.max_length > 100000 ||
        !["text", "textarea"].includes(field.type))
    ) {
      issues.push(
        `Field ${position}: max_length untuk text/textarea harus antara 1 dan 100000.`,
      );
    }
  });

  return issues;
}
