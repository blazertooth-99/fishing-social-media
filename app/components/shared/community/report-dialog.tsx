"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import {
  extractReportErrorMessages,
  submitReport,
  type ReportReason,
  type ReportTargetType,
} from "@/lib/api/reports";

export interface ReportTarget {
  type: ReportTargetType;
  id: string;
  label: string;
}

interface ReportDialogProps {
  target: ReportTarget | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "SPAM", label: "Spam or unwanted commercial promotion" },
  { value: "HARASSMENT", label: "Harassment or abusive behavior" },
  { value: "INAPPROPRIATE", label: "Inappropriate or unsafe content" },
  { value: "MISINFORMATION", label: "Misleading location or false information" },
  { value: "OTHER", label: "Other policy violation" },
];

export default function ReportDialog({
  target,
  open,
  onOpenChange,
}: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason>("SPAM");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  function handleOpenChange(next: boolean) {
    if (submitting) return;
    if (!next) {
      setReason("SPAM");
      setDetails("");
      setSubmitted(false);
      setErrors([]);
    }
    onOpenChange(next);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target) return;
    setErrors([]);
    setSubmitting(true);

    try {
      await submitReport({
        target_type: target.type,
        target_id: target.id,
        reason,
        details: details.trim() || null,
      });
      setSubmitted(true);
    } catch (err) {
      setErrors(extractReportErrorMessages(err, "Could not submit report."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-2xl border border-slate-300 bg-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900">
            Report {target?.type.toLowerCase() ?? "content"}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            {target
              ? `Flag "${target.label}" for moderator review.`
              : "Send a report to moderators."}
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-800">
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="text-xs leading-5">
                <p className="font-semibold">Report received</p>
                <p className="mt-0.5">
                  Thank you. Moderators will review this report shortly.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="min-h-11 rounded-xl bg-primary px-5 text-white hover:bg-[#1a526d]"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="report-reason"
                className="block text-xs font-semibold text-slate-800"
              >
                Reason *
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                disabled={submitting}
                className="min-h-11 w-full rounded-xl border border-[#6E8296] bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123C50]"
              >
                {REPORT_REASONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="report-details"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Additional context (optional)
                </label>
                <span className="text-xs text-slate-600">
                  {details.trim().length}/500
                </span>
              </div>
              <Textarea
                id="report-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explain what happened..."
                maxLength={500}
                rows={3}
                disabled={submitting}
                className="resize-none rounded-xl border-[#6E8296] bg-white text-sm text-slate-900 focus-visible:ring-2 focus-visible:ring-[#123C50]"
              />
            </div>

            {errors.length > 0 && (
              <div
                role="alert"
                className="space-y-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {errors.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            )}

            <DialogFooter className="gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={submitting}
                className="min-h-11 rounded-xl border-[#6E8296] text-slate-800 hover:bg-slate-100"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || !target}
                className="min-h-11 gap-2 rounded-xl bg-red-700 px-5 text-white hover:bg-red-800 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    Sending
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  </>
                ) : (
                  "Submit report"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
