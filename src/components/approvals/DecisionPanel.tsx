"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { apiFetch, isApiError } from "@/lib/api";
import { Alert } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Textarea } from "@/components/ui/FormControls";

type Decision = "approve" | "reject" | "revision";

export function DecisionPanel({
  approvalId,
  onRefresh,
}: {
  approvalId: number;
  onRefresh: () => void | Promise<void>;
}) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const requiresComment = decision === "reject" || decision === "revision";

  async function submit() {
    if (submitting) return;
    if (requiresComment && !comment.trim()) {
      setError("Alasan atau catatan revisi wajib diisi.");
      return;
    }

    setSubmitting(true);
    setError("");
    const endpoint =
      decision === "approve"
        ? `/approvals/${approvalId}/approve`
        : decision === "reject"
          ? `/approvals/${approvalId}/reject`
          : `/approvals/${approvalId}/request-revision`;

    try {
      await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(comment.trim() ? { comment: comment.trim() } : {}),
      });
      setDecision(null);
      setComment("");
      await onRefresh();
    } catch (caught) {
      if (isApiError(caught) && caught.status === 409) {
        setError("Status tugas telah berubah. Data akan diperbarui.");
        setDecision(null);
        await onRefresh();
      } else if (isApiError(caught)) {
        setError(caught.message);
      } else {
        setError("Kegagalan jaringan. Coba lagi.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="decision-title" className="border-2 border-ink bg-surface p-4">
      <h2 id="decision-title" className="font-display text-lg font-black">
        Keputusan
      </h2>
      {error && !(requiresComment && !comment.trim()) ? (
        <div className="mt-3">
          <Alert tone={error.includes("berubah") ? "info" : "danger"}>
            {error}
          </Alert>
        </div>
      ) : null}
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <Button
          disabled={submitting}
          onClick={() => setDecision("approve")}
          icon={<Check className="size-4" aria-hidden="true" />}
        >
          Setujui
        </Button>
        <Button
          variant="danger"
          disabled={submitting}
          onClick={() => setDecision("reject")}
          icon={<X className="size-4" aria-hidden="true" />}
        >
          Tolak
        </Button>
        <Button
          variant="secondary"
          disabled={submitting}
          onClick={() => setDecision("revision")}
          icon={<RotateCcw className="size-4" aria-hidden="true" />}
        >
          Revisi
        </Button>
      </div>

      <Dialog
        open={decision !== null}
        title={
          decision === "approve"
            ? "Konfirmasi persetujuan"
            : decision === "reject"
              ? "Konfirmasi penolakan"
              : "Konfirmasi permintaan revisi"
        }
        description="Keputusan final dikirim ke backend dan status akan diperbarui."
        onClose={() => {
          if (!submitting) setDecision(null);
        }}
      >
        {requiresComment ? (
          <FormField
            label={decision === "reject" ? "Alasan penolakan" : "Catatan revisi"}
            htmlFor="decision-comment"
            required
            error={error && !comment.trim() ? error : undefined}
          >
            <Textarea
              id="decision-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              aria-invalid={Boolean(error && !comment.trim())}
            />
          </FormField>
        ) : (
          <p className="text-sm">Apakah keputusan persetujuan ini sudah tepat?</p>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            disabled={submitting}
            onClick={() => setDecision(null)}
          >
            Batal
          </Button>
          <Button disabled={submitting} onClick={submit}>
            {submitting ? "Mengirim..." : "Kirim keputusan"}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
