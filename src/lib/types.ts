export type RequestStatus =
  | "draft"
  | "pending_approval"
  | "revision_required"
  | "rejected"
  | "completed"
  | "cancelled";

export type ApiError = {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
  request_id?: string;
  status: number;
};

export type ApiEnvelope<T> = {
  data: T;
  meta?: Record<string, string | number | boolean | null>;
};

export type Profile = {
  id: number;
  name: string;
  email: string;
  must_change_password: boolean;
  roles: string[];
  permissions: string[];
};

export type FormFieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "select"
  | "checkbox"
  | "file";

export type SelectOption = {
  label: string;
  value: string;
};

export type FormFieldDefinition = {
  key: string;
  label: string;
  type: FormFieldType;
  required?: boolean;
  max_length?: number;
  options?: SelectOption[];
};

export type FormSchema = {
  version: number;
  fields: FormFieldDefinition[];
};

export type RequestType = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  form_schema?: FormSchema;
};

export type ApproverType =
  | "specific_user"
  | "requester_manager"
  | "department_manager";

export type WorkflowStep = {
  id?: number;
  step_order: number;
  name: string;
  approver_type: ApproverType;
  approver_user_id: number | null;
  approver_department_id: number | null;
  approval_timeout_hours?: number | null;
};

export type WorkflowVersion = {
  id: number;
  workflow_id: number;
  version_number: number;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  published_by: number | null;
  created_by: number;
  steps: WorkflowStep[];
};

export type WorkflowVersionSummary = Pick<
  WorkflowVersion,
  "id" | "version_number" | "status" | "published_at"
>;

export type Workflow = {
  id: number;
  request_type_id: number;
  request_type?: Pick<RequestType, "id" | "name" | "slug">;
  name: string;
  description: string | null;
  status: "active" | "inactive";
  active_version_id: number | null;
  active_version: WorkflowVersionSummary | null;
  versions?: WorkflowVersion[];
};

export type UserListItem = {
  id: number;
  name: string;
  email: string;
  status: string;
  department: { id: number; name: string } | null;
  position: { id: number; name: string } | null;
};

export type DepartmentListItem = {
  id: number;
  name: string;
  code: string;
  status: string;
};

export type RequestSubmission = {
  cycle_number: number;
  form_schema_snapshot: FormSchema;
  form_data: Record<string, unknown>;
  submitted_at: string;
};

export type RequestAttachmentRecord = {
  id: number;
  cycle_number: number;
  original_name: string;
  mime_type: string;
  file_size: number;
  description: string | null;
  field_key: string | null;
  created_at: string | null;
  download_url: string;
};

export type RequestRecord = {
  id: number;
  request_number: string | null;
  title: string;
  status: RequestStatus;
  requester: { id: number; name: string } | null;
  request_type: { id: number; name: string } | null;
  workflow_version: { id: number; version_number: number } | null;
  current_cycle: number | null;
  form_data?: Record<string, unknown>;
  form_schema_snapshot?: FormSchema;
  submissions?: RequestSubmission[];
  attachments?: RequestAttachmentRecord[];
  created_at: string;
  submitted_at: string | null;
};

export type RequestTimelineEntry = {
  type: string;
  actor: { id: number; name: string } | null;
  created_at: string;
  cycle_number: number | null;
  step_name?: string | null;
  comment: string | null;
};

export type ApprovalInboxItem = {
  id: number;
  request_id: number;
  request_number: string | null;
  request_title: string;
  step_name: string | null;
  cycle_number: number;
  status: "pending";
  submitted_at: string | null;
};

export type ApprovalDetail = {
  id: number;
  request_id: number;
  cycle_number: number;
  status: string;
  assigned_at: string;
  due_at: string | null;
  decision_comment: string | null;
  step: {
    id: number;
    step_order: number;
    step_name: string;
    approver_type: ApproverType;
  } | null;
  request: RequestRecord & {
    form_data: Record<string, unknown>;
    form_schema_snapshot: FormSchema;
    submissions: RequestSubmission[];
  };
  history: Array<{
    action: string;
    comment: string | null;
    actor: { id: number; name: string } | null;
    created_at: string | null;
  }>;
};

export type NotificationItem = {
  id: number;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string | null;
};

export type DashboardSummary = {
  unread_notifications: number;
  requester: {
    draft: number;
    pending_approval: number;
    revision_required: number;
    completed: number;
    rejected: number;
    cancelled: number;
    total: number;
  } | null;
  approver: {
    pending_count: number;
    decided_last_7_days: number;
  } | null;
  admin: {
    requests_total: number | null;
    requests_pending: number | null;
    active_workflows: number | null;
    active_request_types: number | null;
  } | null;
  auditor: {
    events_last_24h: number;
    events_total: number;
  } | null;
};

export type DashboardActivityItem = {
  id: string;
  type: string;
  title: string;
  detail: string;
  actor: { id: number; name: string } | null;
  resource_type: string;
  resource_id: number | null;
  created_at: string | null;
};

export type AuditLogEntry = {
  id: number;
  actor: { id: number; name: string } | null;
  action: string;
  target: {
    resource_type: string;
    resource_id: number | null;
  };
  result: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  request_id: number | null;
  correlation_id: string | null;
  ip_address: string | null;
  created_at: string | null;
};

export type AutomationTrigger =
  | "request.submitted"
  | "request.resubmitted"
  | "request.completed"
  | "request.rejected"
  | "request.cancelled"
  | "approval.approved"
  | "approval.revision_requested";

export type AutomationCondition = {
  request_type_id?: number;
  department_id?: number;
};

export type AutomationAction =
  | {
      action_type: "send_notification";
      recipient_mode: "requester" | "specific_user";
      target_user_id: number | null;
      title: string;
      message: string;
    }
  | {
      action_type: "log_audit";
      note: string;
    };

export type AutomationRule = {
  id: number;
  name: string;
  trigger_type: AutomationTrigger;
  condition_config: AutomationCondition | null;
  action_config: AutomationAction;
  is_active: boolean;
  creator: { id: number; name: string } | null;
  created_at: string | null;
  updated_at: string | null;
};

export type AutomationExecutionStatus =
  | "pending"
  | "running"
  | "succeeded"
  | "failed"
  | "skipped";

export type AutomationExecution = {
  id: number;
  automation_rule_id: number;
  rule: Pick<AutomationRule, "id" | "name" | "trigger_type"> | null;
  request: { id: number; request_number: string | null; title: string } | null;
  idempotency_key: string;
  execution_status: AutomationExecutionStatus;
  execution_log: Record<string, unknown> | null;
  executed_at: string | null;
  created_at: string | null;
};
