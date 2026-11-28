import { X } from "lucide-react";

export function Toast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 right-4 z-[60] border-2 border-ink bg-surface p-3 shadow-[4px_4px_0_var(--ink)] sm:left-auto sm:w-[360px]"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-bold">{message}</p>
        <button
          type="button"
          aria-label="Tutup pesan"
          className="grid size-8 shrink-0 place-items-center border-2 border-ink"
          onClick={onClose}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
