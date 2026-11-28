"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { FormSchemaEditor } from "@/components/admin/FormSchemaEditor";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { FormField, Input, Textarea } from "@/components/ui/FormControls";
import { Toast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/api";
import {
  adminErrorMessage,
  adminValidationMessages,
} from "@/lib/admin-errors";
import { validateFormSchema } from "@/lib/form-schema";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";
import type { FormSchema, RequestType } from "@/lib/types";

type RequestTypeDraft = {
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  form_schema: FormSchema;
};

const emptyDraft: RequestTypeDraft = {
  name: "",
  slug: "",
  description: "",
  is_active: true,
  form_schema: { version: 1, fields: [] },
};

function toDraft(requestType: RequestType): RequestTypeDraft {
  return {
    name: requestType.name,
    slug: requestType.slug,
    description: requestType.description ?? "",
    is_active: requestType.is_active,
    form_schema: requestType.form_schema ?? { version: 1, fields: [] },
  };
}

function RequestTypeEditor() {
  const profile = useCurrentProfile();
  const canView = profile?.permissions.includes("request-types.view") ?? false;
  const canCreate = profile?.permissions.includes("request-types.create") ?? false;
  const canUpdate = profile?.permissions.includes("request-types.update") ?? false;
  const canManageStatus =
    profile?.permissions.includes("request-types.manage-status") ?? false;

  const [items, setItems] = useState<RequestType[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<unknown>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<RequestTypeDraft | null>(null);
  const [originalDraft, setOriginalDraft] = useState<RequestTypeDraft | null>(
    null,
  );
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [clientErrors, setClientErrors] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const detailSequence = useRef(0);

  const isDirty = useMemo(
    () =>
      draft !== null &&
      JSON.stringify(draft) !== JSON.stringify(originalDraft),
    [draft, originalDraft],
  );
  useUnsavedChanges(isDirty);

  const refreshList = useCallback(async () => {
    if (!canView) {
      setListLoading(false);
      return;
    }

    setListLoading(true);
    setListError(null);
    try {
      const response = await apiFetch<RequestType[]>("/request-types?per_page=100");
      setItems(response.data);
    } catch (error) {
      setListError(error);
    } finally {
      setListLoading(false);
    }
  }, [canView]);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    apiFetch<RequestType[]>("/request-types?per_page=100")
      .then((response) => {
        if (active) setItems(response.data);
      })
      .catch((error: unknown) => {
        if (active) setListError(error);
      })
      .finally(() => {
        if (active) setListLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canView]);

  const startNew = () => {
    if (isDirty && !window.confirm("Buang perubahan yang belum disimpan?")) return;
    detailSequence.current += 1;
    setSelectedId(null);
    setDraft({ ...emptyDraft, form_schema: { version: 1, fields: [] } });
    setOriginalDraft(null);
    setActionError(null);
    setClientErrors([]);
  };

  const selectRequestType = async (id: number) => {
    if (isDirty && !window.confirm("Buang perubahan yang belum disimpan?")) return;
    const sequence = ++detailSequence.current;
    setSelectedId(id);
    setDraft(null);
    setOriginalDraft(null);
    setDetailLoading(true);
    setActionError(null);
    setClientErrors([]);
    try {
      const response = await apiFetch<RequestType>(`/request-types/${id}`);
      if (sequence !== detailSequence.current) return;
      const next = toDraft(response.data);
      setDraft(next);
      setOriginalDraft(next);
    } catch (error) {
      if (sequence === detailSequence.current) setActionError(error);
    } finally {
      if (sequence === detailSequence.current) setDetailLoading(false);
    }
  };

  const discardChanges = () => {
    if (selectedId === null) {
      setDraft(null);
      setOriginalDraft(null);
    } else if (originalDraft) {
      setDraft(originalDraft);
    }
    setActionError(null);
    setClientErrors([]);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || saving) return;

    const issues = validateFormSchema(draft.form_schema);
    setClientErrors(issues);
    setActionError(null);
    if (issues.length) return;

    setSaving(true);
    try {
      const body = {
        name: draft.name,
        slug: draft.slug,
        description: draft.description || null,
        form_schema: draft.form_schema,
        ...(selectedId === null ? { is_active: true } : {}),
      };
      const response =
        selectedId === null
          ? await apiFetch<RequestType>("/request-types", {
              method: "POST",
              body: JSON.stringify(body),
            })
          : await apiFetch<RequestType>(`/request-types/${selectedId}`, {
              method: "PATCH",
              body: JSON.stringify(body),
            });
      const nextDraft = toDraft(response.data);
      setSelectedId(response.data.id);
      setDraft(nextDraft);
      setOriginalDraft(nextDraft);
      setToast(
        selectedId === null
          ? "Jenis permintaan berhasil dibuat."
          : "Perubahan berhasil disimpan.",
      );
      await refreshList();
    } catch (error) {
      setActionError(error);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    if (!draft || selectedId === null || statusSaving || isDirty) return;
    const nextStatus = !draft.is_active;
    const action = nextStatus ? "mengaktifkan" : "menonaktifkan";
    if (
      !window.confirm(
        `Yakin ingin ${action} jenis permintaan "${draft.name}"?`,
      )
    ) {
      return;
    }

    setStatusSaving(true);
    setActionError(null);
    try {
      const response = await apiFetch<RequestType>(
        `/request-types/${selectedId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ is_active: nextStatus }),
        },
      );
      const nextDraft = toDraft({ ...response.data, form_schema: draft.form_schema });
      setDraft(nextDraft);
      setOriginalDraft(nextDraft);
      setToast(
        nextStatus
          ? "Jenis permintaan diaktifkan."
          : "Jenis permintaan dinonaktifkan.",
      );
      await refreshList();
    } catch (error) {
      setActionError(error);
    } finally {
      setStatusSaving(false);
    }
  };

  if (!canView) {
    return (
      <Alert tone="danger">
        Akses ditolak. Diperlukan permission <code>request-types.view</code>.
      </Alert>
    );
  }

  const validationErrors = adminValidationMessages(actionError);

  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-gray-dark">
        Atur metadata jenis permintaan dan schema formulir sesuai dukungan API.
        Teks bantuan per-field belum dapat disimpan karena belum tersedia dalam
        kontrak backend.
      </p>

      {actionError && !draft ? (
        <Alert tone="danger">
          <p>{adminErrorMessage(actionError, "Detail tidak dapat dimuat.")}</p>
          {selectedId !== null ? (
            <div className="mt-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => void selectRequestType(selectedId)}
              >
                Muat ulang detail
              </Button>
            </div>
          ) : null}
        </Alert>
      ) : null}

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3" aria-label="Daftar jenis permintaan">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-black">Jenis permintaan</h2>
            {canCreate ? (
              <Button type="button" onClick={startNew}>
                Buat baru
              </Button>
            ) : null}
          </div>

          {listError ? (
            <div className="space-y-3">
              <Alert tone="danger">
                {adminErrorMessage(listError, "Daftar tidak dapat dimuat.")}
              </Alert>
              <Button type="button" variant="secondary" onClick={refreshList}>
                Coba lagi
              </Button>
            </div>
          ) : listLoading ? (
            <div className="space-y-3" aria-label="Memuat jenis permintaan">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="Belum ada jenis permintaan"
              description="Buat jenis permintaan pertama untuk mendefinisikan formulir."
            />
          ) : (
            <ul className="grid gap-2">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`w-full min-w-0 border-2 p-3 text-left ${
                      selectedId === item.id
                        ? "border-blue bg-[var(--alert-info)]"
                        : "border-ink bg-surface hover:bg-paper"
                    }`}
                    onClick={() => void selectRequestType(item.id)}
                  >
                    <span className="block break-words font-bold">{item.name}</span>
                    <span className="mt-1 block break-all text-xs text-gray-dark">
                      {item.slug}
                    </span>
                    <span className="mt-2 inline-flex border border-ink px-2 py-1 text-xs font-bold">
                      {item.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="min-w-0 space-y-4">
          {!draft && !detailLoading ? (
            <EmptyState
              title="Pilih atau buat jenis permintaan"
              description="Detail dan editor schema akan tampil di sini."
            />
          ) : detailLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : draft ? (
            <form className="min-w-0 space-y-5" onSubmit={save}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-black">
                    {selectedId === null ? "Jenis permintaan baru" : draft.name}
                  </h2>
                  {selectedId !== null ? (
                    <p className="mt-1 text-sm text-gray-dark">
                      Status: {draft.is_active ? "Aktif" : "Nonaktif"}
                    </p>
                  ) : null}
                </div>
                {selectedId !== null && canManageStatus ? (
                  <Button
                    type="button"
                    variant={draft.is_active ? "danger" : "secondary"}
                    disabled={statusSaving || isDirty}
                    onClick={() => void toggleStatus()}
                  >
                    {statusSaving
                      ? "Memproses..."
                      : draft.is_active
                        ? "Nonaktifkan"
                        : "Aktifkan"}
                  </Button>
                ) : null}
              </div>

              {actionError ? (
                <Alert tone="danger">
                  <p>{adminErrorMessage(actionError, "Perubahan gagal disimpan.")}</p>
                  {validationErrors.length ? (
                    <ul className="mt-2 list-inside list-disc">
                      {validationErrors.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  ) : null}
                </Alert>
              ) : null}
              {clientErrors.length ? (
                <Alert tone="danger">
                  <ul className="list-inside list-disc">
                    {clientErrors.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                </Alert>
              ) : null}

              <div className="grid gap-4 border-2 border-ink bg-surface p-4 sm:grid-cols-2">
                <FormField label="Nama" htmlFor="request-type-name" required>
                  <Input
                    id="request-type-name"
                    maxLength={150}
                    value={draft.name}
                    disabled={selectedId !== null && !canUpdate}
                    onChange={(event) =>
                      setDraft({ ...draft, name: event.target.value })
                    }
                    required
                  />
                </FormField>
                <FormField
                  label="Slug"
                  htmlFor="request-type-slug"
                  hint="Gunakan huruf, angka, tanda hubung, atau garis bawah."
                  required
                >
                  <Input
                    id="request-type-slug"
                    maxLength={150}
                    value={draft.slug}
                    disabled={selectedId !== null && !canUpdate}
                    onChange={(event) =>
                      setDraft({ ...draft, slug: event.target.value })
                    }
                    required
                  />
                </FormField>
                <div className="sm:col-span-2">
                  <FormField label="Deskripsi" htmlFor="request-type-description">
                    <Textarea
                      id="request-type-description"
                      value={draft.description}
                      disabled={selectedId !== null && !canUpdate}
                      onChange={(event) =>
                        setDraft({ ...draft, description: event.target.value })
                      }
                    />
                  </FormField>
                </div>
              </div>

              <div className="border-2 border-ink bg-surface p-4">
                <FormSchemaEditor
                  value={draft.form_schema}
                  disabled={selectedId !== null && !canUpdate}
                  onChange={(form_schema) => setDraft({ ...draft, form_schema })}
                />
              </div>

              <div className="flex flex-wrap gap-3">
                {selectedId === null ? (
                  canCreate ? (
                    <Button type="submit" disabled={saving}>
                      {saving ? "Menyimpan..." : "Buat jenis permintaan"}
                    </Button>
                  ) : null
                ) : canUpdate ? (
                  <Button type="submit" disabled={saving || !isDirty}>
                    {saving ? "Menyimpan..." : "Simpan perubahan"}
                  </Button>
                ) : null}
                {isDirty ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={saving}
                    onClick={discardChanges}
                  >
                    Batalkan perubahan
                  </Button>
                ) : null}
              </div>
            </form>
          ) : null}
        </section>
      </div>

      {toast ? <Toast message={toast} onClose={() => setToast("")} /> : null}
    </div>
  );
}

export default function RequestTypesPage() {
  return (
    <AppShell title="Jenis Permintaan">
      <RequestTypeEditor />
    </AppShell>
  );
}
