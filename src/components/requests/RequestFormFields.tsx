"use client";

import type { FormSchema } from "@/lib/types";
import { Checkbox, FormField, Input, Select, Textarea } from "@/components/ui/FormControls";
import { apiFetch, isApiError } from "@/lib/api";
import type { RequestAttachmentRecord } from "@/lib/types";
import { useState } from "react";

export function RequestFormFields({
  schema,
  values,
  onChange,
  errors = {},
  disabled = false,
  idPrefix = "request",
  requestId,
  cycleNumber,
  attachments = [],
  onAttachmentChange,
}: {
  schema: FormSchema;
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
  idPrefix?: string;
  requestId?: number;
  cycleNumber?: number;
  attachments?: RequestAttachmentRecord[];
  onAttachmentChange?: (
    attachment: RequestAttachmentRecord | null,
    fieldKey: string,
  ) => void;
}) {
  return (
    <div className="grid gap-4">
      {schema.fields.map((field, index) => {
        const id = `${idPrefix}-field-${index}`;
        const error = errors[field.key];
        const value = values[field.key];
        const stringValue =
          typeof value === "string" || typeof value === "number"
            ? String(value)
            : "";
        const commonProps = {
          id,
          disabled,
          required: field.required,
          "aria-invalid": Boolean(error),
          "aria-describedby": error ? `${id}-error` : undefined,
        };

        if (field.type === "file") {
          const attachment =
            attachments.find(
              (item) =>
                item.id === value &&
                (cycleNumber === undefined || item.cycle_number === cycleNumber),
            ) ?? null;
          return (
            <FormField
              key={field.key}
              label={field.label}
              htmlFor={id}
              required={field.required}
              error={error}
            >
              <AttachmentField
                id={id}
                requestId={requestId}
                cycleNumber={cycleNumber}
                attachment={attachment}
                disabled={disabled}
                fieldKey={field.key}
                onChange={(nextAttachment) => {
                  onChange(field.key, nextAttachment?.id ?? null);
                  onAttachmentChange?.(nextAttachment, field.key);
                }}
              />
            </FormField>
          );
        }

        if (field.type === "textarea") {
          return (
            <FormField key={field.key} label={field.label} htmlFor={id} required={field.required} error={error}>
              <Textarea
                {...commonProps}
                maxLength={field.max_length ?? 100000}
                value={stringValue}
                onChange={(event) => onChange(field.key, event.target.value)}
              />
            </FormField>
          );
        }

        function AttachmentField({
          id,
          requestId,
          cycleNumber,
          attachment,
          disabled,
          fieldKey,
          onChange,
        }: {
          id: string;
          requestId?: number;
          cycleNumber?: number;
          attachment: RequestAttachmentRecord | null;
          disabled: boolean;
          fieldKey: string;
          onChange: (attachment: RequestAttachmentRecord | null) => void;
        }) {
          const [busy, setBusy] = useState(false);
          const [error, setError] = useState("");

          async function upload(file: File | undefined): Promise<void> {
            if (!file || !requestId || !cycleNumber) return;
            setBusy(true);
            setError("");
            try {
              const body = new FormData();
              body.append("file", file);
              body.append("field_key", fieldKey);
              const response = await apiFetch<RequestAttachmentRecord>(
                `/requests/${requestId}/attachments`,
                { method: "POST", body },
              );
              onChange(response.data);
            } catch (caught) {
              setError(
                isApiError(caught)
                  ? caught.message
                  : "Lampiran gagal diunggah. Periksa koneksi lalu coba lagi.",
              );
            } finally {
              setBusy(false);
            }
          }

          async function remove(): Promise<void> {
            if (!attachment) return;
            setBusy(true);
            setError("");
            try {
              await apiFetch<{ deleted: boolean }>(`/attachments/${attachment.id}`, {
                method: "DELETE",
              });
              onChange(null);
            } catch (caught) {
              setError(
                isApiError(caught)
                  ? caught.message
                  : "Lampiran gagal dihapus. Periksa koneksi lalu coba lagi.",
              );
            } finally {
              setBusy(false);
            }
          }

          if (attachment) {
            return (
              <div id={id} className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink p-3">
                <a
                  href={attachment.download_url}
                  className="min-w-0 break-all text-sm font-bold underline"
                  rel="noreferrer"
                >
                  {attachment.original_name}
                </a>
                {!disabled ? (
                  <button
                    type="button"
                    className="min-h-10 border-2 border-ink px-3 text-sm font-bold"
                    disabled={busy}
                    onClick={() => void remove()}
                  >
                    {busy ? "Memproses..." : "Hapus"}
                  </button>
                ) : null}
                {error ? <p className="w-full text-sm text-red-text">{error}</p> : null}
              </div>
            );
          }

          if (!requestId || !cycleNumber) {
            return (
              <p id={id} className="border-2 border-dashed border-gray p-3 text-sm text-gray-dark">
                Simpan draft terlebih dahulu untuk menambahkan lampiran.
              </p>
            );
          }

          return (
            <div>
              <input
                id={id}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx"
                disabled={disabled || busy}
                onChange={(event) => {
                  void upload(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
                className="block min-h-11 w-full border-2 border-ink bg-surface p-2 text-sm file:mr-3 file:border-0 file:bg-blue file:px-3 file:py-2 file:font-bold file:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              />
              <p className="mt-1 text-xs text-gray-dark">
                PDF, JPEG, PNG, DOCX, atau XLSX; maksimum 10 MiB.
              </p>
              {busy ? <p className="mt-2 text-sm">Mengunggah lampiran...</p> : null}
              {error ? <p className="mt-2 text-sm text-red-text">{error}</p> : null}
            </div>
          );
        }

        if (field.type === "select") {
          return (
            <FormField key={field.key} label={field.label} htmlFor={id} required={field.required} error={error}>
              <Select
                {...commonProps}
                value={stringValue}
                onChange={(event) => onChange(field.key, event.target.value)}
              >
                <option value="">Pilih {field.label.toLocaleLowerCase("id-ID")}</option>
                {field.options?.map((option) => (
                  <option value={option.value} key={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>
          );
        }

        if (field.type === "checkbox") {
          return (
            <FormField key={field.key} label={field.label} htmlFor={id} required={field.required} error={error}>
              <Checkbox
                {...commonProps}
                checked={value === true}
                onChange={(event) => onChange(field.key, event.target.checked)}
              />
            </FormField>
          );
        }

        return (
          <FormField key={field.key} label={field.label} htmlFor={id} required={field.required} error={error}>
            <Input
              {...commonProps}
              type={field.type === "number" || field.type === "date" ? field.type : "text"}
              maxLength={field.type === "text" ? field.max_length ?? 100000 : undefined}
              value={stringValue}
              onChange={(event) => onChange(field.key, event.target.value)}
            />
          </FormField>
        );
      })}
    </div>
  );
}
