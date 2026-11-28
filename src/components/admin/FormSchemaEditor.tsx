"use client";

import { Button } from "@/components/ui/Button";
import {
  Checkbox,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui/FormControls";
import type {
  FormFieldDefinition,
  FormFieldType,
  FormSchema,
  SelectOption,
} from "@/lib/types";

type Props = {
  value: FormSchema;
  onChange: (value: FormSchema) => void;
  disabled?: boolean;
};

const fieldTypes: { value: FormFieldType; label: string }[] = [
  { value: "text", label: "Teks" },
  { value: "textarea", label: "Teks panjang" },
  { value: "number", label: "Angka" },
  { value: "date", label: "Tanggal" },
  { value: "select", label: "Pilihan" },
  { value: "checkbox", label: "Kotak centang" },
  { value: "file", label: "Lampiran (unggah ditunda)" },
];

export function FormSchemaEditor({ value, onChange, disabled = false }: Props) {
  const updateField = (index: number, patch: Partial<FormFieldDefinition>) => {
    onChange({
      ...value,
      fields: value.fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field,
      ),
    });
  };

  const moveField = (index: number, direction: -1 | 1) => {
    const destination = index + direction;
    if (destination < 0 || destination >= value.fields.length) return;
    const fields = [...value.fields];
    [fields[index], fields[destination]] = [fields[destination], fields[index]];
    onChange({ ...value, fields });
  };

  const removeField = (index: number) => {
    onChange({
      ...value,
      fields: value.fields.filter((_, fieldIndex) => fieldIndex !== index),
    });
  };

  const addField = () => {
    const fieldNumber = value.fields.length + 1;
    onChange({
      ...value,
      fields: [
        ...value.fields,
        {
          key: `field_${fieldNumber}`,
          label: `Field ${fieldNumber}`,
          type: "text",
          required: false,
        },
      ],
    });
  };

  const changeType = (index: number, type: FormFieldType) => {
    const field = value.fields[index];
    const next: FormFieldDefinition = { ...field, type };
    if (type === "select") next.options = field.options ?? [];
    else delete next.options;
    if (!["text", "textarea"].includes(type)) delete next.max_length;
    updateField(index, next);
  };

  const updateOption = (
    fieldIndex: number,
    optionIndex: number,
    patch: Partial<SelectOption>,
  ) => {
    const options = value.fields[fieldIndex].options ?? [];
    updateField(fieldIndex, {
      options: options.map((option, index) =>
        index === optionIndex ? { ...option, ...patch } : option,
      ),
    });
  };

  return (
    <section aria-labelledby="schema-fields-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="schema-fields-title" className="font-display text-lg font-black">
            Field formulir
          </h3>
          <p className="mt-1 text-sm text-gray-dark">
            Hanya properti yang didukung API yang dapat disimpan.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          onClick={addField}
        >
          Tambah field
        </Button>
      </div>

      <FormField label="Versi schema" htmlFor="form-schema-version" required>
        <Input
          id="form-schema-version"
          type="number"
          min={1}
          step={1}
          value={value.version}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...value, version: Number(event.target.value) })
          }
        />
      </FormField>

      {value.fields.length === 0 ? (
        <p className="border-2 border-dashed border-gray p-4 text-sm text-gray-dark">
          Belum ada field. Tambahkan field untuk menyusun formulir.
        </p>
      ) : null}

      {value.fields.map((field, index) => (
        <fieldset
          key={`${index}-${field.key}`}
          className="min-w-0 space-y-4 border-2 border-ink bg-surface p-4"
        >
          <legend className="px-2 font-bold">
            Field {index + 1}: {field.label || "Belum berlabel"}
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Key internal" htmlFor={`field-key-${index}`} required>
              <Input
                id={`field-key-${index}`}
                value={field.key}
                disabled={disabled}
                onChange={(event) => updateField(index, { key: event.target.value })}
              />
            </FormField>
            <FormField label="Label" htmlFor={`field-label-${index}`} required>
              <Input
                id={`field-label-${index}`}
                value={field.label}
                disabled={disabled}
                onChange={(event) =>
                  updateField(index, { label: event.target.value })
                }
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tipe field" htmlFor={`field-type-${index}`} required>
              <Select
                id={`field-type-${index}`}
                value={field.type}
                disabled={disabled}
                onChange={(event) =>
                  changeType(index, event.target.value as FormFieldType)
                }
              >
                {fieldTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </Select>
            </FormField>
            {["text", "textarea"].includes(field.type) ? (
              <FormField
                label="Batas karakter"
                htmlFor={`field-max-length-${index}`}
                hint="Opsional; hanya berlaku untuk text/textarea, maksimum 100000."
              >
                <Input
                  id={`field-max-length-${index}`}
                  type="number"
                  min={1}
                  max={100000}
                  step={1}
                  value={field.max_length ?? ""}
                  disabled={disabled}
                  onChange={(event) =>
                    updateField(index, {
                      max_length: event.target.value
                        ? Number(event.target.value)
                        : undefined,
                    })
                  }
                />
              </FormField>
            ) : null}
          </div>

          <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
            <Checkbox
              checked={field.required ?? false}
              disabled={disabled}
              onChange={(event) =>
                updateField(index, { required: event.target.checked })
              }
            />
            Wajib diisi
          </label>

          {field.type === "select" ? (
            <div className="space-y-3 border-l-4 border-blue pl-4">
              <h4 className="font-bold">Opsi pilihan</h4>
              {(field.options ?? []).map((option, optionIndex) => (
                <div
                  className="grid min-w-0 gap-3 sm:grid-cols-[1fr_1fr_auto]"
                  key={`${optionIndex}-${option.value}`}
                >
                  <FormField
                    label={`Label opsi ${optionIndex + 1}`}
                    htmlFor={`field-option-label-${index}-${optionIndex}`}
                    required
                  >
                    <Input
                      id={`field-option-label-${index}-${optionIndex}`}
                      value={option.label}
                      disabled={disabled}
                      onChange={(event) =>
                        updateOption(index, optionIndex, {
                          label: event.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField
                    label={`Value opsi ${optionIndex + 1}`}
                    htmlFor={`field-option-value-${index}-${optionIndex}`}
                    required
                  >
                    <Input
                      id={`field-option-value-${index}-${optionIndex}`}
                      value={option.value}
                      disabled={disabled}
                      onChange={(event) =>
                        updateOption(index, optionIndex, {
                          value: event.target.value,
                        })
                      }
                    />
                  </FormField>
                  <Button
                    type="button"
                    variant="danger"
                    disabled={disabled}
                    className="self-end"
                    onClick={() =>
                      updateField(index, {
                        options: (field.options ?? []).filter(
                          (_, candidate) => candidate !== optionIndex,
                        ),
                      })
                    }
                    aria-label={`Hapus opsi ${optionIndex + 1}`}
                  >
                    Hapus
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                disabled={disabled}
                onClick={() =>
                  updateField(index, {
                    options: [
                      ...(field.options ?? []),
                      { label: "", value: "" },
                    ],
                  })
                }
              >
                Tambah opsi
              </Button>
            </div>
          ) : null}

          {field.type === "file" ? (
            <p className="text-sm text-gray-dark">
              Schema tipe file dapat disimpan, tetapi unggah lampiran belum
              tersedia pada fase ini.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2 border-t border-gray pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={disabled || index === 0}
              onClick={() => moveField(index, -1)}
              aria-label={`Pindahkan field ${index + 1} ke atas`}
            >
              Naik
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={disabled || index === value.fields.length - 1}
              onClick={() => moveField(index, 1)}
              aria-label={`Pindahkan field ${index + 1} ke bawah`}
            >
              Turun
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={disabled}
              onClick={() => removeField(index)}
            >
              Hapus field
            </Button>
          </div>
        </fieldset>
      ))}

      <section
        aria-labelledby="form-preview-title"
        className="space-y-4 border-t-2 border-ink pt-4"
      >
        <div>
          <h3
            id="form-preview-title"
            className="font-display text-lg font-black"
          >
            Pratinjau formulir
          </h3>
          <p className="mt-1 text-sm text-gray-dark">
            Tampilan contoh untuk requester; belum menyimpan nilai isian.
          </p>
        </div>
        {value.fields.length === 0 ? (
          <p className="text-sm text-gray-dark">Field formulir belum ditambahkan.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {value.fields.map((field, index) => {
              const id = `form-preview-field-${index}`;
              if (field.type === "file") {
                return (
                  <div className="space-y-2" key={`${index}-${field.key}`}>
                    <p className="text-sm font-bold">
                      {field.label || `Field ${index + 1}`}
                      {field.required ? " *" : ""}
                    </p>
                    <p className="border-2 border-dashed border-gray p-3 text-sm text-gray-dark">
                      Unggah lampiran belum tersedia.
                    </p>
                  </div>
                );
              }

              return (
                <FormField
                  key={`${index}-${field.key}`}
                  label={field.label || `Field ${index + 1}`}
                  htmlFor={id}
                  required={field.required}
                >
                  {field.type === "textarea" ? (
                    <Textarea
                      id={id}
                      maxLength={field.max_length}
                      disabled
                    />
                  ) : field.type === "select" ? (
                    <Select id={id} disabled>
                      <option value="">Pilih opsi</option>
                      {(field.options ?? []).map((option, optionIndex) => (
                        <option
                          key={`${optionIndex}-${option.value}`}
                          value={option.value}
                        >
                          {option.label || "Opsi"}
                        </option>
                      ))}
                    </Select>
                  ) : field.type === "checkbox" ? (
                    <Checkbox id={id} disabled />
                  ) : (
                    <Input
                      id={id}
                      type={field.type === "text" ? "text" : field.type}
                      maxLength={field.max_length}
                      disabled
                    />
                  )}
                </FormField>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}
