import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorkflowStepsEditor } from "@/components/admin/WorkflowStepsEditor";
import type { WorkflowStep } from "@/lib/types";

describe("WorkflowStepsEditor", () => {
  it("limits resolver choices to supported types and clears fixed approvers when changed", () => {
    const steps: WorkflowStep[] = [
      {
        step_order: 1,
        name: "Manager",
        approver_type: "specific_user",
        approver_user_id: 7,
        approver_department_id: null,
      },
    ];
    const onChange = vi.fn();

    render(
      <WorkflowStepsEditor
        steps={steps}
        users={[]}
        departments={[]}
        canViewUsers
        canViewDepartments
        onChange={onChange}
      />,
    );

    const resolver = screen.getByLabelText(/Resolver approver/);
    expect(screen.getByRole("option", { name: "Atasan requester" })).toBeVisible();
    expect(screen.queryByRole("option", { name: /role|position/i })).toBeNull();

    fireEvent.change(resolver, { target: { value: "requester_manager" } });
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({
        approver_type: "requester_manager",
        approver_user_id: null,
        approver_department_id: null,
      }),
    ]);
  });
});
