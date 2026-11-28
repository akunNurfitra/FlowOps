"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/ui/AppShell";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { FormField, Input, Select } from "@/components/ui/FormControls";
import { RequestFormFields } from "@/components/requests/RequestFormFields";
import { apiFetch, isApiError } from "@/lib/api";
import type { ApiError, RequestRecord, RequestType } from "@/lib/types";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";

function toFieldErrors(error: ApiError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.errors ?? {})) {
    const field = key.startsWith("form_data.") ? key.slice("form_data.".length) : key;
    result[field] = messages[0] ?? error.message;
  }
  return result;
}

function CreateRequestContent() {
  const router = useRouter();
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState("");
  const [schema, setSchema] = useState<RequestType["form_schema"]>();
  const [title, setTitle] = useState("");
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [loadingSchema, setLoadingSchema] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    apiFetch<RequestType[]>("/request-types?is_active=1")
      .then((response) => {
        if (!active) return;
        const activeTypes = response.data.filter((requestType) => requestType.is_active);
        setRequestTypes(activeTypes);
        const firstTypeId = activeTypes[0]?.id;
        if (firstTypeId) {
          setLoadingSchema(true);
          setSelectedTypeId(String(firstTypeId));
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught);
      })
      .finally(() => {
        if (active) setLoadingTypes(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!selectedTypeId) return;
    apiFetch<RequestType>(`/request-types/${selectedTypeId}`)
      .then((response) => {
        if (active) {
          setSchema(response.data.form_schema);
          setFormData({});
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught);
      })
      .finally(() => {
        if (active) setLoadingSchema(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTypeId]);

  useUnsavedChanges(Boolean(title || Object.keys(formData).length) && !busy);

  async function createDraft(): Promise<void> {
    if (!selectedTypeId) return;
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const response = await apiFetch<RequestRecord>("/requests", {
        method: "POST",
        body: JSON.stringify({
          request_type_id: Number(selectedTypeId),
          title,
          form_data: formData,
        }),
      });
      router.push(`/requests/${response.data.id}`);
    } catch (caught) {
      if (isApiError(caught) && caught.status === 422) {
        setFieldErrors(toFieldErrors(caught));
      }
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  const errorMessage =
    isApiError(error) && error.status === 403
      ? "Anda tidak memiliki izin untuk membuat request atau melihat jenis request."
      : isApiError(error)
        ? error.message
        : "Koneksi ke server gagal. Periksa jaringan lalu coba lagi.";

  return (
    <>
      <div className="mb-5">
        <p className="text-xs font-bold text-gray-dark">Request baru</p>
        <h2 className="font-display text-2xl font-black">Buat permintaan</h2>
      </div>

      {loadingTypes ? (
        <Skeleton className="h-48 w-full" />
      ) : error && !requestTypes.length ? (
        <Alert tone="danger">{errorMessage}</Alert>
      ) : !requestTypes.length ? (
        <EmptyState
          title="Tidak ada jenis permintaan aktif"
          description="Hubungi administrator jika Anda perlu mengajukan request."
        />
      ) : (
        <div className="max-w-3xl space-y-5">
          {error ? <Alert tone="danger">{errorMessage}</Alert> : null}
          <section className="space-y-4 border-2 border-ink bg-surface p-4 sm:p-5">
            <FormField label="Jenis permintaan" htmlFor="request-type" required>
              <Select
                id="request-type"
                value={selectedTypeId}
                disabled={busy}
                onChange={(event) => {
                  const nextTypeId = event.target.value;
                  if (
                    (title || Object.keys(formData).length > 0) &&
                    !window.confirm("Mengganti jenis akan menghapus data form yang sedang diisi. Lanjutkan?")
                  ) {
                    return;
                  }
                  setSelectedTypeId(nextTypeId);
                  setSchema(undefined);
                  setFormData({});
                  setLoadingSchema(Boolean(nextTypeId));
                  setError(null);
                  setFieldErrors({});
                }}
              >
                {requestTypes.map((requestType) => (
                  <option value={requestType.id} key={requestType.id}>
                    {requestType.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              label="Judul permintaan"
              htmlFor="request-title"
              required
              error={fieldErrors.title}
            >
              <Input
                id="request-title"
                value={title}
                maxLength={200}
                disabled={busy}
                onChange={(event) => setTitle(event.target.value)}
                aria-invalid={Boolean(fieldErrors.title)}
              />
            </FormField>
          </section>

          {loadingSchema ? (
            <Skeleton className="h-48 w-full" />
          ) : schema ? (
            <section className="space-y-4 border-2 border-ink bg-surface p-4 sm:p-5">
              <h3 className="font-display text-lg font-black">Data permintaan</h3>
              <RequestFormFields
                schema={schema}
                values={formData}
                onChange={(key, value) =>
                  setFormData((previous) => ({ ...previous, [key]: value }))
                }
                errors={fieldErrors}
                disabled={busy}
                idPrefix="new-request"
              />
            </section>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Button disabled={busy || loadingSchema || !schema || !title.trim()} onClick={() => void createDraft()}>
              {busy ? "Membuat draft..." : "Simpan sebagai draft"}
            </Button>
            <Link
              href="/requests"
              className="inline-flex min-h-11 items-center border-2 border-ink bg-surface px-4 py-2 text-sm font-bold"
            >
              Kembali
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

export default function CreateRequestPage() {
  return (
    <AppShell title="Buat Permintaan">
      <CreateRequestContent />
    </AppShell>
  );
}
