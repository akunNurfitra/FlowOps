"use client";

import { Button } from "@/components/ui/Button";
import { FormField, Input, Select } from "@/components/ui/FormControls";
import type {
  ApproverType,
  DepartmentListItem,
  UserListItem,
  WorkflowStep,
} from "@/lib/types";

type Props = {
  steps: WorkflowStep[];
  users: UserListItem[];
  departments: DepartmentListItem[];
  canViewUsers: boolean;
  canViewDepartments: boolean;
  disabled?: boolean;
  onChange: (steps: WorkflowStep[]) => void;
};

const approverTypes: { value: ApproverType; label: string }[] = [
  { value: "specific_user", label: "Pengguna tertentu" },
  { value: "requester_manager", label: "Atasan requester" },
  { value: "department_manager", label: "Manager departemen" },
];

export function WorkflowStepsEditor({
  steps,
  users,
  departments,
  canViewUsers,
  canViewDepartments,
  disabled = false,
  onChange,
}: Props) {
  const updateStep = (index: number, patch: Partial<WorkflowStep>) => {
    onChange(
      steps.map((step, stepIndex) =>
        stepIndex === index
          ? { ...step, ...patch, step_order: index + 1 }
          : step,
      ),
    );
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const destination = index + direction;
    if (destination < 0 || destination >= steps.length) return;
    const reordered = [...steps];
    [reordered[index], reordered[destination]] = [
      reordered[destination],
      reordered[index],
    ];
    onChange(
      reordered.map((step, stepIndex) => ({
        ...step,
        step_order: stepIndex + 1,
      })),
    );
  };

  const addStep = () => {
    onChange([
      ...steps,
      {
        step_order: steps.length + 1,
        name: `Langkah ${steps.length + 1}`,
        approver_type: "specific_user",
        approver_user_id: null,
        approver_department_id: null,
      },
    ]);
  };

  const removeStep = (index: number) => {
    onChange(
      steps
        .filter((_, stepIndex) => stepIndex !== index)
        .map((step, stepIndex) => ({ ...step, step_order: stepIndex + 1 })),
    );
  };

  const changeApproverType = (index: number, approver_type: ApproverType) => {
    updateStep(index, {
      approver_type,
      approver_user_id: null,
      approver_department_id: null,
    });
  };

  return (
    <section aria-labelledby="workflow-steps-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="workflow-steps-title" className="font-display text-lg font-black">
            Urutan persetujuan
          </h3>
          <p className="mt-1 text-sm text-gray-dark">
            Resolver role dan position tidak didukung.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          onClick={addStep}
        >
          Tambah langkah
        </Button>
      </div>

      {steps.length === 0 ? (
        <p className="border-2 border-dashed border-gray p-4 text-sm text-gray-dark">
          Belum ada langkah. Workflow harus memiliki langkah valid sebelum
          dipublikasikan.
        </p>
      ) : null}

      {steps.map((step, index) => (
        <fieldset
          key={step.id ?? `new-step-${index}`}
          className="min-w-0 space-y-4 border-2 border-ink bg-surface p-4"
        >
          <legend className="px-2 font-bold">
            Langkah {index + 1}: {step.name || "Belum bernama"}
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Nama langkah"
              htmlFor={`workflow-step-name-${index}`}
              required
            >
              <Input
                id={`workflow-step-name-${index}`}
                maxLength={150}
                value={step.name}
                disabled={disabled}
                onChange={(event) => updateStep(index, { name: event.target.value })}
              />
            </FormField>
            <FormField
              label="Resolver approver"
              htmlFor={`workflow-step-approver-${index}`}
              required
            >
              <Select
                id={`workflow-step-approver-${index}`}
                value={step.approver_type}
                disabled={disabled}
                onChange={(event) =>
                  changeApproverType(index, event.target.value as ApproverType)
                }
              >
                {approverTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          {step.approver_type === "specific_user" ? (
            <FormField
              label="Pengguna aktif"
              htmlFor={`workflow-step-user-${index}`}
              required
              hint={
                canViewUsers
                  ? "Hanya pengguna berstatus aktif yang dapat dipilih."
                  : "Akun ini tidak memiliki permission users.view untuk memuat daftar."
              }
            >
              <Select
                id={`workflow-step-user-${index}`}
                value={step.approver_user_id ?? ""}
                disabled={disabled || !canViewUsers}
                onChange={(event) =>
                  updateStep(index, {
                    approver_user_id: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
              >
                <option value="">Pilih pengguna</option>
                {users
                  .filter((user) => user.status === "active")
                  .map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
              </Select>
            </FormField>
          ) : null}

          {step.approver_type === "department_manager" ? (
            <FormField
              label="Departemen target"
              htmlFor={`workflow-step-department-${index}`}
              required
              hint={
                canViewDepartments
                  ? "Backend memvalidasi manager aktif saat workflow dipublikasikan."
                  : "Akun ini tidak memiliki permission departments.view untuk memuat daftar."
              }
            >
              <Select
                id={`workflow-step-department-${index}`}
                value={step.approver_department_id ?? ""}
                disabled={disabled || !canViewDepartments}
                onChange={(event) =>
                  updateStep(index, {
                    approver_department_id: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
              >
                <option value="">Pilih departemen</option>
                {departments
                  .filter((department) => department.status === "active")
                  .map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name} ({department.code})
                    </option>
                  ))}
              </Select>
            </FormField>
          ) : null}

          {step.approver_type === "requester_manager" ? (
            <p className="border-l-4 border-blue pl-3 text-sm text-gray-dark">
              Atasan ditentukan dari relasi requester saat request dikirim.
              Keberadaan relasi tersebut divalidasi pada proses submit.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2 border-t border-gray pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={disabled || index === 0}
              onClick={() => moveStep(index, -1)}
              aria-label={`Pindahkan langkah ${index + 1} ke atas`}
            >
              Naik
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={disabled || index === steps.length - 1}
              onClick={() => moveStep(index, 1)}
              aria-label={`Pindahkan langkah ${index + 1} ke bawah`}
            >
              Turun
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={disabled}
              onClick={() => removeStep(index)}
            >
              Hapus langkah
            </Button>
          </div>
        </fieldset>
      ))}
    </section>
  );
}
