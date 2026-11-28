import {
  CheckCircle2,
  CircleDashed,
  Clock3,
  RotateCcw,
  Ban,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { RequestStatus } from "@/lib/types";

const statusConfig: Record<
  RequestStatus,
  { label: string; icon: LucideIcon; className: string }
> = {
  draft: {
    label: "Draft",
    icon: CircleDashed,
    className: "border-gray bg-status-draft text-gray-dark",
  },
  pending_approval: {
    label: "Menunggu Persetujuan",
    icon: Clock3,
    className: "border-amber bg-status-pending text-status-pending-text",
  },
  revision_required: {
    label: "Perlu Revisi",
    icon: RotateCcw,
    className:
      "border-status-revision-text bg-status-revision text-status-revision-text",
  },
  rejected: {
    label: "Ditolak",
    icon: XCircle,
    className: "border-status-rejected-text bg-status-rejected text-status-rejected-text",
  },
  completed: {
    label: "Selesai",
    icon: CheckCircle2,
    className: "border-status-completed-text bg-status-completed text-status-completed-text",
  },
  cancelled: {
    label: "Dibatalkan",
    icon: Ban,
    className: "border-gray-dark bg-status-cancelled text-gray-dark line-through",
  },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const config = statusConfig[status];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border-2 px-2 py-1 text-xs font-bold ${config.className}`}
    >
      <Icon aria-hidden="true" className="size-4" />
      {config.label}
    </span>
  );
}
