"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WorkflowStepsEditor } from "@/components/admin/WorkflowStepsEditor";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Input, Select, Textarea } from "@/components/ui/FormControls";
import { Toast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/api";
import {
  adminErrorMessage,
  adminValidationMessages,
} from "@/lib/admin-errors";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";
import type {
  DepartmentListItem,
  RequestType,
  UserListItem,
  Workflow,
  WorkflowStep,
  WorkflowVersion,
} from "@/lib/types";

type WorkflowMetadata = {
  name: string;
  description: string;
};

function stepsForVersion(version: WorkflowVersion | undefined): WorkflowStep[] {
  return (
    version?.steps.map((step, index) => ({
      ...step,
      step_order: index + 1,
      approver_user_id: step.approver_user_id ?? null,
      approver_department_id: step.approver_department_id ?? null,
    })) ?? []
  );
}

function WorkflowsEditor() {
  const profile = useCurrentProfile();
  const permissions = profile?.permissions ?? [];
  const canView = permissions.includes("workflows.view");
  const canCreate = permissions.includes("workflows.create");
  const canUpdate = permissions.includes("workflows.update");
  const canManage = permissions.includes("workflows.manage");
  const canPublish = permissions.includes("workflows.publish");
  const canViewRequestTypes = permissions.includes("request-types.view");
  const canViewUsers = permissions.includes("users.view");
  const canViewDepartments = permissions.includes("departments.view");

  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<unknown>(null);
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([]);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentListItem[]>([]);
  const [lookupErrors, setLookupErrors] = useState<string[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [versions, setVersions] = useState<WorkflowVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [metadata, setMetadata] = useState<WorkflowMetadata | null>(null);
  const [savedMetadata, setSavedMetadata] = useState<WorkflowMetadata | null>(
    null,
  );
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [savedSteps, setSavedSteps] = useState<WorkflowStep[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [savingAction, setSavingAction] = useState<
    "create" | "metadata" | "steps" | "version" | "validate" | "publish" | null
  >(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newRequestTypeId, setNewRequestTypeId] = useState("");
  const [newWorkflowName, setNewWorkflowName] = useState("");
  const [newWorkflowDescription, setNewWorkflowDescription] = useState("");
  const [toast, setToast] = useState("");
  const detailSequence = useRef(0);

  const selectedVersion = versions.find(
    (version) => version.id === selectedVersionId,
  );
  const metadataDirty =
    metadata !== null &&
    savedMetadata !== null &&
    JSON.stringify(metadata) !== JSON.stringify(savedMetadata);
  const stepsDirty = JSON.stringify(steps) !== JSON.stringify(savedSteps);
  const isDirty = metadataDirty || stepsDirty;
  useUnsavedChanges(isDirty);

  const refreshList = useCallback(async () => {
    if (!canView) {
      setListLoading(false);
      return;
    }

    setListLoading(true);
    setListError(null);
    try {
      const response = await apiFetch<Workflow[]>("/workflows?per_page=100");
      setWorkflows(response.data);
    } catch (error) {
      setListError(error);
    } finally {
      setListLoading(false);
    }
  }, [canView]);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    apiFetch<Workflow[]>("/workflows?per_page=100")
      .then((response) => {
        if (active) setWorkflows(response.data);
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

  useEffect(() => {
    let active = true;
    const loadLookups = async () => {
      const requests: Promise<void>[] = [];
      const errors: string[] = [];

      if (canViewRequestTypes) {
        requests.push(
          apiFetch<RequestType[]>("/request-types?per_page=100")
            .then((response) => {
              if (active) setRequestTypes(response.data);
            })
            .catch((error: unknown) => {
              errors.push(
                `Jenis permintaan: ${adminErrorMessage(error, "daftar tidak dapat dimuat.")}`,
              );
            }),
        );
      }
      if (canViewUsers) {
        requests.push(
          apiFetch<UserListItem[]>("/users?per_page=100")
            .then((response) => {
              if (active) setUsers(response.data);
            })
            .catch((error: unknown) => {
              errors.push(
                `Pengguna: ${adminErrorMessage(error, "daftar tidak dapat dimuat.")}`,
              );
            }),
        );
      }
      if (canViewDepartments) {
        requests.push(
          apiFetch<DepartmentListItem[]>("/departments?per_page=100")
            .then((response) => {
              if (active) setDepartments(response.data);
            })
            .catch((error: unknown) => {
              errors.push(
                `Departemen: ${adminErrorMessage(error, "daftar tidak dapat dimuat.")}`,
              );
            }),
        );
      }

      await Promise.all(requests);
      if (active) setLookupErrors(errors);
    };

    void loadLookups();
    return () => {
      active = false;
    };
  }, [canViewRequestTypes, canViewUsers, canViewDepartments]);

  const loadWorkflow = async (id: number) => {
    const sequence = ++detailSequence.current;
    setDetailLoading(true);
    setActionError(null);
    try {
      const response = await apiFetch<Workflow>(`/workflows/${id}`);
      if (sequence !== detailSequence.current) return;

      const detail = response.data;
      const nextVersions = detail.versions ?? [];
      const initialVersion =
        nextVersions.find((version) => version.status === "draft") ??
        nextVersions.find((version) => version.id === detail.active_version_id) ??
        nextVersions[0];
      const nextMetadata = {
        name: detail.name,
        description: detail.description ?? "",
      };
      const nextSteps = stepsForVersion(initialVersion);

      setSelectedWorkflow(detail);
      setVersions(nextVersions);
      setSelectedVersionId(initialVersion?.id ?? null);
      setMetadata(nextMetadata);
      setSavedMetadata(nextMetadata);
      setSteps(nextSteps);
      setSavedSteps(nextSteps);
    } catch (error) {
      if (sequence === detailSequence.current) setActionError(error);
    } finally {
      if (sequence === detailSequence.current) setDetailLoading(false);
    }
  };

  const selectWorkflow = async (id: number) => {
    if (isDirty && !window.confirm("Buang perubahan yang belum disimpan?")) return;
    setSelectedWorkflow(null);
    setVersions([]);
    setSelectedVersionId(null);
    setMetadata(null);
    setSavedMetadata(null);
    setSteps([]);
    setSavedSteps([]);
    await loadWorkflow(id);
  };

  const selectVersion = (id: number) => {
    if (isDirty && !window.confirm("Buang perubahan yang belum disimpan?")) return;
    const version = versions.find((candidate) => candidate.id === id);
    if (!version) return;
    const nextSteps = stepsForVersion(version);
    setSelectedVersionId(id);
    setSteps(nextSteps);
    setSavedSteps(nextSteps);
    setActionError(null);
  };

  const discardChanges = () => {
    if (savedMetadata) setMetadata(savedMetadata);
    setSteps(savedSteps);
    setActionError(null);
  };

  const createWorkflow = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingAction) return;
    setSavingAction("create");
    setActionError(null);
    try {
      const response = await apiFetch<Workflow>("/workflows", {
        method: "POST",
        body: JSON.stringify({
          request_type_id: Number(newRequestTypeId),
          name: newWorkflowName,
          description: newWorkflowDescription || null,
        }),
      });
      setCreateDialogOpen(false);
      setNewWorkflowName("");
      setNewWorkflowDescription("");
      setNewRequestTypeId("");
      setToast("Workflow berhasil dibuat.");
      await refreshList();
      await loadWorkflow(response.data.id);
    } catch (error) {
      setActionError(error);
    } finally {
      setSavingAction(null);
    }
  };

  const saveMetadata = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedWorkflow || !metadata || savingAction) return;
    setSavingAction("metadata");
    setActionError(null);
    try {
      const response = await apiFetch<Workflow>(
        `/workflows/${selectedWorkflow.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            name: metadata.name,
            description: metadata.description || null,
          }),
        },
      );
      const nextMetadata = {
        name: response.data.name,
        description: response.data.description ?? "",
      };
      setSelectedWorkflow(response.data);
      setMetadata(nextMetadata);
      setSavedMetadata(nextMetadata);
      setToast("Metadata workflow berhasil disimpan.");
      await refreshList();
    } catch (error) {
      setActionError(error);
    } finally {
      setSavingAction(null);
    }
  };

  const saveSteps = async () => {
    if (
      !selectedVersion ||
      selectedVersion.status !== "draft" ||
      !canManage ||
      savingAction
    ) {
      return;
    }

    setSavingAction("steps");
    setActionError(null);
    try {
      const response = await apiFetch<WorkflowVersion>(
        `/workflow-versions/${selectedVersion.id}/steps`,
        {
          method: "PUT",
          body: JSON.stringify({
            steps: steps.map((step, index) => ({
              step_order: index + 1,
              name: step.name,
              approver_type: step.approver_type,
              approver_user_id:
                step.approver_type === "specific_user"
                  ? step.approver_user_id
                  : null,
              approver_department_id:
                step.approver_type === "department_manager"
                  ? step.approver_department_id
                  : null,
              ...(step.approval_timeout_hours !== undefined
                ? { approval_timeout_hours: step.approval_timeout_hours }
                : {}),
            })),
          }),
        },
      );
      const nextSteps = stepsForVersion(response.data);
      setVersions((current) =>
        current.map((version) =>
          version.id === response.data.id ? response.data : version,
        ),
      );
      setSteps(nextSteps);
      setSavedSteps(nextSteps);
      setToast("Urutan persetujuan berhasil disimpan.");
    } catch (error) {
      setActionError(error);
    } finally {
      setSavingAction(null);
    }
  };

  const createDraftVersion = async () => {
    if (!selectedWorkflow || savingAction || isDirty) return;
    setSavingAction("version");
    setActionError(null);
    try {
      await apiFetch<WorkflowVersion>(
        `/workflows/${selectedWorkflow.id}/versions`,
        { method: "POST" },
      );
      await loadWorkflow(selectedWorkflow.id);
      setToast("Draft versi baru berhasil dibuat.");
    } catch (error) {
      setActionError(error);
    } finally {
      setSavingAction(null);
    }
  };

  const validateForPublish = async (openDialog: boolean) => {
    if (!selectedVersion || isDirty || savingAction) return;
    if (!canManage) {
      if (openDialog && canPublish) setPublishDialogOpen(true);
      return;
    }
    setSavingAction("validate");
    setActionError(null);
    try {
      await apiFetch<{ id: number; valid: boolean; errors: string[] }>(
        `/workflow-versions/${selectedVersion.id}/validate`,
        { method: "POST" },
      );
      if (openDialog) setPublishDialogOpen(true);
      else setToast("Validasi workflow berhasil.");
    } catch (error) {
      setActionError(error);
    } finally {
      setSavingAction(null);
    }
  };

  const publishVersion = async () => {
    if (
      !selectedWorkflow ||
      !selectedVersion ||
      selectedVersion.status !== "draft" ||
      !canPublish ||
      isDirty ||
      savingAction
    ) {
      return;
    }
    setSavingAction("publish");
    setActionError(null);
    try {
      await apiFetch<WorkflowVersion>(
        `/workflow-versions/${selectedVersion.id}/publish`,
        { method: "POST" },
      );
      setPublishDialogOpen(false);
      await Promise.all([
        refreshList(),
        loadWorkflow(selectedWorkflow.id),
      ]);
      setToast("Workflow berhasil dipublikasikan.");
    } catch (error) {
      setActionError(error);
    } finally {
      setSavingAction(null);
    }
  };

  const refreshSelected = async () => {
    if (!selectedWorkflow) return;
    if (isDirty && !window.confirm("Muat ulang dan buang perubahan lokal?")) return;
    await loadWorkflow(selectedWorkflow.id);
  };

  const availableRequestTypes = useMemo(
    () =>
      requestTypes.filter(
        (requestType) =>
          !workflows.some(
            (workflow) => workflow.request_type_id === requestType.id,
          ),
      ),
    [requestTypes, workflows],
  );

  if (!canView) {
    return (
      <Alert tone="danger">
        Akses ditolak. Diperlukan permission <code>workflows.view</code>.
      </Alert>
    );
  }

  const validationErrors = adminValidationMessages(actionError);
  const isDraft = selectedVersion?.status === "draft";
  const busy = savingAction !== null;

  return (
    <div className="space-y-5">
      <Alert>
        Workflow published bersifat read-only. Resolver atasan requester dan
        validasi self-approval bergantung pada data requester saat request
        dikirim.
      </Alert>

      {lookupErrors.length ? (
        <Alert tone="danger">
          <p>Data pilihan untuk editor tidak seluruhnya tersedia:</p>
          <ul className="mt-2 list-inside list-disc">
            {lookupErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      {actionError ? (
        <Alert tone="danger">
          <p>{adminErrorMessage(actionError, "Aksi workflow gagal.")}</p>
          {validationErrors.length ? (
            <ul className="mt-2 list-inside list-disc">
              {validationErrors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          ) : null}
          {selectedWorkflow ? (
            <div className="mt-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => void refreshSelected()}
              >
                Muat ulang workflow
              </Button>
            </div>
          ) : null}
        </Alert>
      ) : null}

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3" aria-label="Daftar workflow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-black">Workflow</h2>
            {canCreate ? (
              <Button
                type="button"
                onClick={() => {
                  setActionError(null);
                  setCreateDialogOpen(true);
                }}
              >
                Buat baru
              </Button>
            ) : null}
          </div>

          {listError ? (
            <div className="space-y-3">
              <Alert tone="danger">
                {adminErrorMessage(listError, "Daftar workflow tidak dapat dimuat.")}
              </Alert>
              <Button type="button" variant="secondary" onClick={refreshList}>
                Coba lagi
              </Button>
            </div>
          ) : listLoading ? (
            <div className="space-y-3" aria-label="Memuat workflow">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : workflows.length === 0 ? (
            <EmptyState
              title="Belum ada workflow"
              description="Buat workflow dan pilih satu jenis permintaan."
            />
          ) : (
            <ul className="grid gap-2">
              {workflows.map((workflow) => (
                <li key={workflow.id}>
                  <button
                    type="button"
                    className={`w-full min-w-0 border-2 p-3 text-left ${
                      selectedWorkflow?.id === workflow.id
                        ? "border-blue bg-[var(--alert-info)]"
                        : "border-ink bg-surface hover:bg-paper"
                    }`}
                    onClick={() => void selectWorkflow(workflow.id)}
                  >
                    <span className="block break-words font-bold">
                      {workflow.name}
                    </span>
                    <span className="mt-1 block break-words text-xs text-gray-dark">
                      {workflow.request_type?.name ?? "Jenis permintaan"}
                    </span>
                    <span className="mt-2 inline-flex border border-ink px-2 py-1 text-xs font-bold">
                      {workflow.active_version
                        ? `v${workflow.active_version.version_number} published`
                        : "Belum dipublikasikan"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="min-w-0 space-y-5">
          {!selectedWorkflow && !detailLoading ? (
            <EmptyState
              title="Pilih workflow"
              description="Metadata, versi, dan langkah persetujuan akan tampil di sini."
            />
          ) : detailLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : selectedWorkflow && metadata ? (
            <>
              <section className="space-y-4 border-2 border-ink bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-black">
                      {selectedWorkflow.name}
                    </h2>
                    <p className="mt-1 text-sm text-gray-dark">
                      {selectedWorkflow.request_type?.name ??
                        `Jenis #${selectedWorkflow.request_type_id}`}
                    </p>
                  </div>
                  <span className="border-2 border-ink px-2 py-1 text-xs font-bold">
                    {selectedWorkflow.status === "active" ? "Aktif" : "Nonaktif"}
                  </span>
                </div>

                <form
                  className="grid gap-4 sm:grid-cols-2"
                  onSubmit={saveMetadata}
                >
                  <FormField label="Nama workflow" htmlFor="workflow-name" required>
                    <Input
                      id="workflow-name"
                      maxLength={150}
                      value={metadata.name}
                      disabled={!canUpdate}
                      onChange={(event) =>
                        setMetadata({ ...metadata, name: event.target.value })
                      }
                      required
                    />
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField
                      label="Deskripsi"
                      htmlFor="workflow-description"
                    >
                      <Textarea
                        id="workflow-description"
                        value={metadata.description}
                        disabled={!canUpdate}
                        onChange={(event) =>
                          setMetadata({
                            ...metadata,
                            description: event.target.value,
                          })
                        }
                      />
                    </FormField>
                  </div>
                  {canUpdate ? (
                    <div className="flex flex-wrap gap-3 sm:col-span-2">
                      <Button
                        type="submit"
                        disabled={!metadataDirty || busy}
                      >
                        {savingAction === "metadata"
                          ? "Menyimpan..."
                          : "Simpan metadata"}
                      </Button>
                    </div>
                  ) : null}
                </form>

                <div className="grid gap-3 border-t border-gray pt-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <FormField
                    label="Versi workflow"
                    htmlFor="workflow-version"
                  >
                    <Select
                      id="workflow-version"
                      value={selectedVersionId ?? ""}
                      disabled={!versions.length || busy}
                      onChange={(event) =>
                        void selectVersion(Number(event.target.value))
                      }
                    >
                      {versions.map((version) => (
                        <option key={version.id} value={version.id}>
                          v{version.version_number} - {version.status}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  {canManage && !isDraft ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={busy || isDirty}
                      className="self-end"
                      onClick={() => void createDraftVersion()}
                    >
                      Buat draft baru
                    </Button>
                  ) : null}
                </div>

                {selectedVersion ? (
                  <p className="text-sm text-gray-dark">
                    Status versi: <strong>{selectedVersion.status}</strong>
                    {selectedVersion.published_at
                      ? ` · Dipublikasikan ${new Date(selectedVersion.published_at).toLocaleString("id-ID")}`
                      : ""}
                  </p>
                ) : (
                  <p className="text-sm text-gray-dark">
                    Workflow ini belum memiliki versi.
                  </p>
                )}
              </section>

              {selectedVersion ? (
                <section className="space-y-4 border-2 border-ink bg-surface p-4">
                  <WorkflowStepsEditor
                    steps={steps}
                    users={users}
                    departments={departments}
                    canViewUsers={canViewUsers}
                    canViewDepartments={canViewDepartments}
                    disabled={!canManage || !isDraft || busy}
                    onChange={setSteps}
                  />
                  {isDraft && (canManage || canPublish) ? (
                    <div className="flex flex-wrap gap-3 border-t border-gray pt-4">
                      {canManage ? (
                        <>
                          <Button
                            type="button"
                            disabled={!stepsDirty || busy}
                            onClick={() => void saveSteps()}
                          >
                            {savingAction === "steps"
                              ? "Menyimpan..."
                              : "Simpan langkah"}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={busy || isDirty}
                            onClick={() => void validateForPublish(false)}
                          >
                            {savingAction === "validate"
                              ? "Memvalidasi..."
                              : "Validasi workflow"}
                          </Button>
                        </>
                      ) : null}
                      {canPublish ? (
                        <Button
                          type="button"
                          disabled={busy || isDirty}
                          onClick={() => void validateForPublish(true)}
                        >
                          Publikasikan
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              ) : null}

              {isDirty ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={discardChanges}
                >
                  Buang perubahan lokal
                </Button>
              ) : null}
            </>
          ) : null}
        </section>
      </div>

      <Dialog
        open={createDialogOpen}
        title="Buat workflow"
        description="Setiap jenis permintaan hanya memiliki satu workflow."
        onClose={() => !busy && setCreateDialogOpen(false)}
      >
        <form className="space-y-4" onSubmit={createWorkflow}>
          {actionError ? (
            <Alert tone="danger">
              <p>{adminErrorMessage(actionError, "Workflow gagal dibuat.")}</p>
              {validationErrors.length ? (
                <ul className="mt-2 list-inside list-disc">
                  {validationErrors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              ) : null}
            </Alert>
          ) : null}
          <FormField
            label="Jenis permintaan"
            htmlFor="new-workflow-request-type"
            required
          >
            <Select
              id="new-workflow-request-type"
              value={newRequestTypeId}
              disabled={!canViewRequestTypes || !availableRequestTypes.length}
              onChange={(event) => setNewRequestTypeId(event.target.value)}
              required
            >
              <option value="">Pilih jenis permintaan</option>
              {availableRequestTypes.map((requestType) => (
                <option key={requestType.id} value={requestType.id}>
                  {requestType.name}
                </option>
              ))}
            </Select>
          </FormField>
          {!canViewRequestTypes ? (
            <Alert tone="danger">
              Permission <code>request-types.view</code> diperlukan untuk memilih
              jenis permintaan.
            </Alert>
          ) : null}
          {canViewRequestTypes && !availableRequestTypes.length ? (
            <Alert>
              Semua jenis permintaan yang tersedia sudah memiliki workflow.
            </Alert>
          ) : null}
          <FormField label="Nama workflow" htmlFor="new-workflow-name" required>
            <Input
              id="new-workflow-name"
              maxLength={150}
              value={newWorkflowName}
              onChange={(event) => setNewWorkflowName(event.target.value)}
              required
            />
          </FormField>
          <FormField
            label="Deskripsi"
            htmlFor="new-workflow-description"
          >
            <Textarea
              id="new-workflow-description"
              value={newWorkflowDescription}
              onChange={(event) => setNewWorkflowDescription(event.target.value)}
            />
          </FormField>
          <div className="flex flex-wrap gap-3">
            <Button
              type="submit"
              disabled={
                busy ||
                !canCreate ||
                !canViewRequestTypes ||
                !availableRequestTypes.length
              }
            >
              {savingAction === "create" ? "Membuat..." : "Buat workflow"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setCreateDialogOpen(false)}
            >
              Batal
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={publishDialogOpen}
        title="Publikasikan workflow?"
        description="Versi yang dipublikasikan tidak dapat diedit. Request baru akan menggunakan versi ini; request yang sudah berjalan tetap memakai versi yang dipin sebelumnya."
        onClose={() => !busy && setPublishDialogOpen(false)}
      >
        {actionError ? (
          <Alert tone="danger">
            <p>{adminErrorMessage(actionError, "Workflow gagal dipublikasikan.")}</p>
            {validationErrors.length ? (
              <ul className="mt-2 list-inside list-disc">
                {validationErrors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            ) : null}
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={busy || !canPublish}
            onClick={() => void publishVersion()}
          >
            {savingAction === "publish" ? "Mempublikasikan..." : "Ya, publikasikan"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => setPublishDialogOpen(false)}
          >
            Batal
          </Button>
        </div>
      </Dialog>

      {toast ? <Toast message={toast} onClose={() => setToast("")} /> : null}
    </div>
  );
}

export default function WorkflowsPage() {
  return (
    <AppShell title="Workflow">
      <WorkflowsEditor />
    </AppShell>
  );
}
