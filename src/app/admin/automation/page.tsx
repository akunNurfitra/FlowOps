"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { FormField, Input, Select, Textarea } from "@/components/ui/FormControls";
import { Pagination } from "@/components/ui/Pagination";
import { Toast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/api";
import {
  adminErrorMessage,
  adminValidationMessages,
} from "@/lib/admin-errors";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";
import type {
  AutomationAction,
  AutomationExecution,
  AutomationExecutionStatus,
  AutomationRule,
  AutomationTrigger,
} from "@/lib/types";

type RuleDraft = {
  name: string;
  trigger_type: AutomationTrigger;
  request_type_id: string;
  department_id: string;
  action_type: AutomationAction["action_type"];
  recipient_mode: "requester" | "specific_user";
  target_user_id: string;
  title: string;
  message: string;
  note: string;
  is_active: boolean;
};

const emptyDraft: RuleDraft = {
  name: "",
  trigger_type: "request.submitted",
  request_type_id: "",
  department_id: "",
  action_type: "send_notification",
  recipient_mode: "requester",
  target_user_id: "",
  title: "",
  message: "",
  note: "",
  is_active: true,
};

const triggers: { value: AutomationTrigger; label: string }[] = [
  { value: "request.submitted", label: "Request diajukan" },
  { value: "request.resubmitted", label: "Request diajukan ulang" },
  { value: "request.completed", label: "Request selesai" },
  { value: "request.rejected", label: "Request ditolak" },
  { value: "request.cancelled", label: "Request dibatalkan" },
  { value: "approval.approved", label: "Approval disetujui" },
  { value: "approval.revision_requested", label: "Revisi diminta" },
];

const executionStatuses: { value: AutomationExecutionStatus; label: string }[] = [
  { value: "pending", label: "Menunggu" },
  { value: "running", label: "Berjalan" },
  { value: "succeeded", label: "Berhasil" },
  { value: "failed", label: "Gagal" },
  { value: "skipped", label: "Dilewati" },
];

function ruleToDraft(rule: AutomationRule): RuleDraft {
  const action = rule.action_config;
  return {
    ...emptyDraft,
    name: rule.name,
    trigger_type: rule.trigger_type,
    request_type_id: rule.condition_config?.request_type_id
      ? String(rule.condition_config.request_type_id)
      : "",
    department_id: rule.condition_config?.department_id
      ? String(rule.condition_config.department_id)
      : "",
    action_type: action.action_type,
    recipient_mode:
      action.action_type === "send_notification"
        ? action.recipient_mode
        : "requester",
    target_user_id:
      action.action_type === "send_notification" && action.target_user_id
        ? String(action.target_user_id)
        : "",
    title: action.action_type === "send_notification" ? action.title : "",
    message: action.action_type === "send_notification" ? action.message : "",
    note: action.action_type === "log_audit" ? action.note : "",
    is_active: rule.is_active,
  };
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function AutomationContent() {
  const permissions = useCurrentProfile()?.permissions ?? [];
  const canViewRules = permissions.includes("automation.view");
  const canManage = permissions.includes("automation.manage");
  const canViewExecutions = permissions.includes("automation.executions.view");

  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [rulePage, setRulePage] = useState(1);
  const [ruleLastPage, setRuleLastPage] = useState(1);
  const [triggerFilter, setTriggerFilter] = useState("");
  const [rulesLoading, setRulesLoading] = useState(true);
  const [rulesError, setRulesError] = useState<unknown>(null);

  const [executions, setExecutions] = useState<AutomationExecution[]>([]);
  const [executionPage, setExecutionPage] = useState(1);
  const [executionLastPage, setExecutionLastPage] = useState(1);
  const [executionStatus, setExecutionStatus] = useState("");
  const [executionRuleId, setExecutionRuleId] = useState("");
  const [executionsLoading, setExecutionsLoading] = useState(true);
  const [executionsError, setExecutionsError] = useState<unknown>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);
  const [draft, setDraft] = useState<RuleDraft>(emptyDraft);
  const [savedDraft, setSavedDraft] = useState<RuleDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [toast, setToast] = useState("");
  const dirty = editorOpen && JSON.stringify(draft) !== JSON.stringify(savedDraft);
  useUnsavedChanges(dirty && !saving);

  const loadRules = useCallback(async () => {
    if (!canViewRules) return;
    setRulesLoading(true);
    setRulesError(null);
    try {
      const params = new URLSearchParams({
        page: String(rulePage),
        per_page: "15",
      });
      if (triggerFilter) params.set("trigger_type", triggerFilter);
      const response = await apiFetch<AutomationRule[]>(
        `/automation-rules?${params.toString()}`,
      );
      setRules(response.data);
      setRuleLastPage(Number(response.meta?.last_page ?? 1));
    } catch (error) {
      setRulesError(error);
    } finally {
      setRulesLoading(false);
    }
  }, [canViewRules, rulePage, triggerFilter]);

  useEffect(() => {
    if (!canViewRules) return;
    let active = true;
    const params = new URLSearchParams({
      page: String(rulePage),
      per_page: "15",
    });
    if (triggerFilter) params.set("trigger_type", triggerFilter);
    apiFetch<AutomationRule[]>(`/automation-rules?${params.toString()}`)
      .then((response) => {
        if (!active) return;
        setRules(response.data);
        setRuleLastPage(Number(response.meta?.last_page ?? 1));
        setRulesError(null);
      })
      .catch((error: unknown) => {
        if (active) setRulesError(error);
      })
      .finally(() => {
        if (active) setRulesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canViewRules, rulePage, triggerFilter]);

  useEffect(() => {
    if (!canViewExecutions) return;
    let active = true;
    const params = new URLSearchParams({
      page: String(executionPage),
      per_page: "15",
    });
    if (executionStatus) params.set("execution_status", executionStatus);
    if (executionRuleId) params.set("automation_rule_id", executionRuleId);
    apiFetch<AutomationExecution[]>(
      `/automation-executions?${params.toString()}`,
    )
      .then((response) => {
        if (!active) return;
        setExecutions(response.data);
        setExecutionLastPage(Number(response.meta?.last_page ?? 1));
        setExecutionsError(null);
      })
      .catch((error: unknown) => {
        if (active) setExecutionsError(error);
      })
      .finally(() => {
        if (active) setExecutionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    canViewExecutions,
    executionPage,
    executionRuleId,
    executionStatus,
  ]);

  const startCreate = () => {
    setEditingRule(null);
    setDraft({ ...emptyDraft });
    setSavedDraft({ ...emptyDraft });
    setActionError(null);
    setEditorOpen(true);
  };

  const startEdit = (rule: AutomationRule) => {
    const nextDraft = ruleToDraft(rule);
    setEditingRule(rule);
    setDraft(nextDraft);
    setSavedDraft(nextDraft);
    setActionError(null);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    if (dirty && !window.confirm("Buang perubahan aturan yang belum disimpan?")) {
      return;
    }
    setEditorOpen(false);
    setEditingRule(null);
    setActionError(null);
  };

  const saveRule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setActionError(null);

    const conditionConfig = {
      ...(draft.request_type_id
        ? { request_type_id: Number(draft.request_type_id) }
        : {}),
      ...(draft.department_id
        ? { department_id: Number(draft.department_id) }
        : {}),
    };
    const actionConfig: AutomationAction =
      draft.action_type === "send_notification"
        ? {
            action_type: "send_notification",
            recipient_mode: draft.recipient_mode,
            target_user_id:
              draft.recipient_mode === "specific_user"
                ? Number(draft.target_user_id)
                : null,
            title: draft.title,
            message: draft.message,
          }
        : {
            action_type: "log_audit",
            note: draft.note,
          };

    try {
      const body = {
        name: draft.name,
        trigger_type: draft.trigger_type,
        condition_config:
          Object.keys(conditionConfig).length > 0 ? conditionConfig : null,
        action_config: actionConfig,
        is_active: draft.is_active,
      };
      const response = await apiFetch<AutomationRule>(
        editingRule
          ? `/automation-rules/${editingRule.id}`
          : "/automation-rules",
        {
          method: editingRule ? "PATCH" : "POST",
          body: JSON.stringify(body),
        },
      );
      setDraft(ruleToDraft(response.data));
      setSavedDraft(ruleToDraft(response.data));
      setEditingRule(response.data);
      setEditorOpen(false);
      setToast(editingRule ? "Aturan otomasi diperbarui." : "Aturan otomasi dibuat.");
      await loadRules();
    } catch (error) {
      setActionError(error);
    } finally {
      setSaving(false);
    }
  };

  const toggleRule = async (rule: AutomationRule) => {
    const nextActive = !rule.is_active;
    if (
      !window.confirm(
        `${nextActive ? "Aktifkan" : "Nonaktifkan"} aturan "${rule.name}"?`,
      )
    ) {
      return;
    }
    setRulesError(null);
    try {
      await apiFetch<AutomationRule>(`/automation-rules/${rule.id}/status`, {
        method: "POST",
        body: JSON.stringify({ is_active: nextActive }),
      });
      setToast(nextActive ? "Aturan diaktifkan." : "Aturan dinonaktifkan.");
      await loadRules();
    } catch (error) {
      setRulesError(error);
    }
  };

  const ruleColumns: Column<AutomationRule>[] = [
      {
        key: "name",
        header: "Aturan",
        mobileLabel: "Aturan",
        render: (rule) => (
          <>
            <span className="block font-bold">{rule.name}</span>
            <span className="block text-xs text-gray-dark">
              {rule.action_config.action_type === "send_notification"
                ? "Kirim notifikasi"
                : "Catat audit"}
            </span>
          </>
        ),
      },
      {
        key: "trigger",
        header: "Trigger",
        render: (rule) =>
          triggers.find((trigger) => trigger.value === rule.trigger_type)?.label ??
          rule.trigger_type,
      },
      {
        key: "state",
        header: "Status",
        render: (rule) => (
          <span className="font-bold">
            {rule.is_active ? "Aktif" : "Nonaktif"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "Aksi",
        render: (rule) => (
          <div className="flex flex-wrap gap-2">
            {canManage ? (
              <>
                <Button variant="secondary" onClick={() => startEdit(rule)}>
                  Ubah
                </Button>
                <Button
                  variant={rule.is_active ? "danger" : "primary"}
                  onClick={() => void toggleRule(rule)}
                >
                  {rule.is_active ? "Nonaktifkan" : "Aktifkan"}
                </Button>
              </>
            ) : null}
          </div>
        ),
      },
  ];

  const executionColumns: Column<AutomationExecution>[] = [
    {
      key: "rule",
      header: "Aturan",
      mobileLabel: "Aturan",
      render: (execution) => (
        <>
          <span className="block font-bold">{execution.rule?.name ?? "Aturan dihapus"}</span>
          <span className="block text-xs text-gray-dark">
            {execution.rule?.trigger_type ?? "—"}
          </span>
        </>
      ),
    },
    {
      key: "request",
      header: "Request",
      render: (execution) =>
        execution.request
          ? `${execution.request.request_number ?? `#${execution.request.id}`} — ${execution.request.title}`
          : "—",
    },
    {
      key: "status",
      header: "Hasil",
      render: (execution) => (
        <div>
          <span className="font-bold">
            {executionStatuses.find(
              (status) => status.value === execution.execution_status,
            )?.label ?? execution.execution_status}
          </span>
          {execution.execution_status === "failed" &&
          typeof execution.execution_log?.error === "string" ? (
            <p className="mt-1 max-w-xs break-words text-xs text-red-text">
              {execution.execution_log.error}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "created",
      header: "Waktu",
      render: (execution) => (
        <time className="tabular">{formatDate(execution.created_at)}</time>
      ),
    },
  ];

  const validationMessages = adminValidationMessages(actionError);
  const hasRulesAccess = canViewRules || canManage;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-gray-dark">Aksi terbatas, dieksekusi melalui queue</p>
          <h2 className="font-display text-2xl font-black">Otomasi</h2>
        </div>
        {canManage ? (
          <Button onClick={startCreate}>Buat aturan</Button>
        ) : null}
      </header>

      {editorOpen ? (
        <section className="border-2 border-ink bg-surface p-4 sm:p-5">
          <h3 className="font-display text-lg font-black">
            {editingRule ? "Ubah aturan otomasi" : "Aturan otomasi baru"}
          </h3>
          {actionError ? (
            <div className="mt-3 space-y-2">
              <Alert tone="danger">
                {adminErrorMessage(actionError, "Aturan tidak dapat disimpan.")}
              </Alert>
              {validationMessages.length ? (
                <ul className="list-inside list-disc text-sm text-red-text">
                  {validationMessages.map((message, index) => (
                    <li key={`${index}-${message}`}>{message}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          <form onSubmit={saveRule} className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormField label="Nama aturan" htmlFor="automation-name" required>
              <Input
                id="automation-name"
                value={draft.name}
                maxLength={150}
                required
                disabled={saving}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, name: event.target.value }))
                }
              />
            </FormField>
            <FormField label="Trigger" htmlFor="automation-trigger" required>
              <Select
                id="automation-trigger"
                value={draft.trigger_type}
                disabled={saving}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    trigger_type: event.target.value as AutomationTrigger,
                  }))
                }
              >
                {triggers.map((trigger) => (
                  <option value={trigger.value} key={trigger.value}>
                    {trigger.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <fieldset className="space-y-3 border-2 border-ink p-3 sm:col-span-2">
              <legend className="px-2 font-bold">Kondisi opsional</legend>
              <p className="text-xs text-gray-dark">
                Jika diisi, request harus cocok dengan semua kondisi yang dipilih.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="ID jenis permintaan"
                  htmlFor="automation-request-type"
                  hint="Kosongkan agar berlaku untuk semua jenis request."
                >
                  <Input
                    id="automation-request-type"
                    type="number"
                    min={1}
                    step={1}
                    value={draft.request_type_id}
                    disabled={saving}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        request_type_id: event.target.value,
                      }))
                    }
                  />
                </FormField>
                <FormField
                  label="ID departemen"
                  htmlFor="automation-department"
                  hint="Kosongkan agar berlaku untuk semua departemen."
                >
                  <Input
                    id="automation-department"
                    type="number"
                    min={1}
                    step={1}
                    value={draft.department_id}
                    disabled={saving}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        department_id: event.target.value,
                      }))
                    }
                  />
                </FormField>
              </div>
            </fieldset>

            <FormField label="Jenis aksi" htmlFor="automation-action" required>
              <Select
                id="automation-action"
                value={draft.action_type}
                disabled={saving}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    action_type: event.target.value as RuleDraft["action_type"],
                  }))
                }
              >
                <option value="send_notification">Kirim notifikasi</option>
                <option value="log_audit">Catat audit</option>
              </Select>
            </FormField>

            {draft.action_type === "send_notification" ? (
              <>
                <FormField
                  label="Penerima"
                  htmlFor="automation-recipient"
                  required
                >
                  <Select
                    id="automation-recipient"
                    value={draft.recipient_mode}
                    disabled={saving}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        recipient_mode: event.target.value as RuleDraft["recipient_mode"],
                      }))
                    }
                  >
                    <option value="requester">Requester</option>
                    <option value="specific_user">Pengguna tertentu</option>
                  </Select>
                </FormField>
                {draft.recipient_mode === "specific_user" ? (
                  <FormField
                    label="ID pengguna aktif"
                    htmlFor="automation-target-user"
                    required
                    hint="Backend memvalidasi bahwa pengguna masih aktif."
                  >
                    <Input
                      id="automation-target-user"
                      type="number"
                      min={1}
                      step={1}
                      value={draft.target_user_id}
                      required
                      disabled={saving}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          target_user_id: event.target.value,
                        }))
                      }
                    />
                  </FormField>
                ) : null}
                <FormField label="Judul notifikasi" htmlFor="automation-title" required>
                  <Input
                    id="automation-title"
                    value={draft.title}
                    maxLength={200}
                    required
                    disabled={saving}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, title: event.target.value }))
                    }
                  />
                </FormField>
                <FormField label="Pesan notifikasi" htmlFor="automation-message" required>
                  <Textarea
                    id="automation-message"
                    value={draft.message}
                    maxLength={1000}
                    required
                    disabled={saving}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, message: event.target.value }))
                    }
                  />
                </FormField>
              </>
            ) : (
              <FormField
                label="Catatan audit"
                htmlFor="automation-note"
                required
                hint="Maksimum 500 karakter."
              >
                <Textarea
                  id="automation-note"
                  value={draft.note}
                  maxLength={500}
                  required
                  disabled={saving}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, note: event.target.value }))
                  }
                />
              </FormField>
            )}

            <label className="flex min-h-11 items-center gap-3 text-sm font-bold sm:col-span-2">
              <input
                type="checkbox"
                className="size-5 accent-blue"
                checked={draft.is_active}
                disabled={saving}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    is_active: event.target.checked,
                  }))
                }
              />
              Aktifkan aturan setelah disimpan
            </label>

            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan aturan"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={closeEditor}
              >
                Batal
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {hasRulesAccess ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-black">Aturan</h3>
              <p className="text-sm text-gray-dark">
                Hanya trigger dan aksi yang disediakan sistem yang dapat dipakai.
              </p>
            </div>
            {canViewRules ? (
              <FormField label="Filter trigger" htmlFor="automation-trigger-filter">
                <Select
                  id="automation-trigger-filter"
                  value={triggerFilter}
                  onChange={(event) => {
                    setRulesLoading(true);
                    setRulePage(1);
                    setTriggerFilter(event.target.value);
                  }}
                >
                  <option value="">Semua trigger</option>
                  {triggers.map((trigger) => (
                    <option key={trigger.value} value={trigger.value}>
                      {trigger.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : null}
          </div>

          {rulesError ? (
            <Alert tone="danger">
              {adminErrorMessage(rulesError, "Daftar aturan tidak dapat dimuat.")}
            </Alert>
          ) : null}
          {canViewRules && rulesLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : canViewRules ? (
            <>
              <DataTable
                columns={ruleColumns}
                rows={rules}
                empty={
                  <EmptyState
                    title="Belum ada aturan"
                    description="Buat aturan untuk mengotomasi aksi server yang tersedia."
                  />
                }
              />
              {rules.length ? (
                <Pagination
                  page={rulePage}
                  lastPage={ruleLastPage}
                  onChange={(nextPage) => {
                    setRulesLoading(true);
                    setRulePage(nextPage);
                  }}
                />
              ) : null}
            </>
          ) : (
            <Alert>
              Akun ini dapat mengelola aturan, tetapi tidak memiliki izin untuk
              melihat daftar aturan.
            </Alert>
          )}
        </section>
      ) : null}

      {canViewExecutions ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-black">Riwayat eksekusi</h3>
              <p className="text-sm text-gray-dark">
                Eksekusi dibuat oleh event bisnis dan dijalankan melalui queue.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Status eksekusi" htmlFor="automation-execution-status">
                <Select
                  id="automation-execution-status"
                  value={executionStatus}
                  onChange={(event) => {
                    setExecutionsLoading(true);
                    setExecutionPage(1);
                    setExecutionStatus(event.target.value);
                  }}
                >
                  <option value="">Semua status</option>
                  {executionStatuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label="ID aturan"
                htmlFor="automation-execution-rule"
                hint="Kosongkan untuk semua aturan."
              >
                <Input
                  id="automation-execution-rule"
                  type="number"
                  min={1}
                  step={1}
                  value={executionRuleId}
                  onChange={(event) => {
                    setExecutionsLoading(true);
                    setExecutionPage(1);
                    setExecutionRuleId(event.target.value);
                  }}
                />
              </FormField>
            </div>
          </div>
          {executionsError ? (
            <Alert tone="danger">
              {adminErrorMessage(
                executionsError,
                "Riwayat eksekusi tidak dapat dimuat.",
              )}
            </Alert>
          ) : null}
          {executionsLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <>
              <DataTable
                columns={executionColumns}
                rows={executions}
                empty={
                  <EmptyState
                    title="Belum ada eksekusi"
                    description="Riwayat akan muncul setelah event yang cocok diproses."
                  />
                }
              />
              {executions.length ? (
                <Pagination
                  page={executionPage}
                  lastPage={executionLastPage}
                  onChange={(nextPage) => {
                    setExecutionsLoading(true);
                    setExecutionPage(nextPage);
                  }}
                />
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {toast ? <Toast message={toast} onClose={() => setToast("")} /> : null}
    </div>
  );
}

export default function AutomationPage() {
  return (
    <AppShell title="Otomasi">
      <AutomationContent />
    </AppShell>
  );
}
