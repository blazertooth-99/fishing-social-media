"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  extractReportErrorMessages,
  submitReport,
  type ReportReason,
  type ReportTargetType,
} from "@/lib/api/reports";
import { invalidateSessionCache } from "@/lib/api/session";

const TARGET_TYPES: ReportTargetType[] = [
  "POST",
  "COMMENT",
  "USER",
  "SPOT",
  "PLACE",
  "COMMUNITY",
];

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "SPAM", label: "Spam or unwanted links" },
  { value: "HARASSMENT", label: "Harassment or abuse" },
  { value: "INAPPROPRIATE", label: "Inappropriate content" },
  { value: "MISINFORMATION", label: "Misleading spot or catch info" },
  { value: "OTHER", label: "Other issue" },
];

export function HelpSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  // Report Modal wired to POST /api/v1/reports
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [targetType, setTargetType] = useState<ReportTargetType>("POST");
  const [targetId, setTargetId] = useState("");
  const [reason, setReason] = useState<ReportReason>("SPAM");
  const [reportDetails, setReportDetails] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const faqs = [
    {
      q: "How does location privacy work when posting a catch?",
      a: "You can choose Exact GPS, Approximate (shifted to a 2 km grid), or Private when creating a post or fishing spot. You can also set your preferred default in Settings > Privacy.",
    },
    {
      q: "How do I log catches, gear, and fishing trips?",
      a: "Open your Profile and switch to the Catches, Gear, or Stats tabs to record catches, manage your tackle box, and review trip history.",
    },
    {
      q: "What should I do if I see spam or illegal fishing practices?",
      a: "Use Submit a Report below with the target type, entity UUID, and reason. Reports are sent directly to moderation via POST /api/v1/reports.",
    },
    {
      q: "How do I switch between Light and Dark themes?",
      a: "Go to Settings > More settings and choose Light, Dark, or System. Your choice is saved automatically across reloads.",
    },
  ];

  const filteredFaqs = faqs.filter(
    (f) =>
      f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmittingReport) return;
    if (!targetId.trim()) {
      setReportError("Target ID (UUID) is required.");
      return;
    }
    try {
      setIsSubmittingReport(true);
      setReportError(null);
      await submitReport({
        target_type: targetType,
        target_id: targetId.trim(),
        reason,
        details: reportDetails.trim() || undefined,
      });
      setIsReportModalOpen(false);
      setTargetId("");
      setReportDetails("");
      showToast("Report submitted to moderation");
    } catch (err) {
      setReportError(extractReportErrorMessages(err)[0]);
    } finally {
      setIsSubmittingReport(false);
    }
  }

  function handleClearCache() {
    invalidateSessionCache();
    showToast("Session cache cleared");
  }

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-border bg-primary px-4 py-3 text-sm text-primary-foreground shadow-lg"
        >
          <Check size={16} className="text-[#9EEAFF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* SEARCH HELP CENTER */}
      <div className="relative">
        <Search
          size={17}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          placeholder="Search Fishman help topics..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search help topics"
          className="h-11 rounded-xl border-border bg-card pl-11 pr-4 text-sm text-foreground shadow-none"
        />
      </div>

      {/* REPORT & SAFETY */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
        <button
          type="button"
          onClick={() => {
            setReportError(null);
            setIsReportModalOpen(true);
          }}
          className="flex min-h-14 w-full items-center justify-between p-5 text-left transition-colors hover:bg-text-hover"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangle size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Submit Moderation Report
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Report a post, comment, user, spot, place, or community
              </p>
            </div>
          </div>
          <ChevronRight size={18} className="text-muted-foreground" />
        </button>

        <div className="flex w-full items-center justify-between p-5 text-left">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <ShieldCheck size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Community Safety &amp; Location Privacy
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                EXIF/GPS metadata is stripped from uploaded media automatically
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-icon">Active</span>
        </div>
      </div>

      {/* FAQ ACCORDION */}
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Frequently Asked Questions
      </h3>

      <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
        {filteredFaqs.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            No matching help topics for &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          filteredFaqs.map((faq, idx) => (
            <div key={idx}>
              <button
                type="button"
                aria-expanded={expandedFaq === idx}
                onClick={() =>
                  setExpandedFaq(expandedFaq === idx ? null : idx)
                }
                className="flex min-h-12 w-full items-center justify-between gap-3 p-4 text-left text-sm font-medium text-foreground transition-colors hover:bg-text-hover sm:p-5"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  size={17}
                  className={`shrink-0 text-muted-foreground transition-transform duration-200 ${
                    expandedFaq === idx ? "rotate-180 text-foreground" : ""
                  }`}
                />
              </button>
              {expandedFaq === idx && (
                <div className="bg-background px-5 py-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {faq.a}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* APP INFO & CACHE */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-foreground">
              About Fishman
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Fishing social network, catch logbook, and spot directory
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearCache}
            className="min-h-10 rounded-full border-border text-xs font-semibold text-foreground hover:bg-text-hover"
          >
            <Trash2 size={14} className="mr-1.5 text-muted-foreground" />
            Clear session cache
          </Button>
        </div>
      </div>

      {/* REPORT DIALOG */}
      <Dialog open={isReportModalOpen} onOpenChange={setIsReportModalOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              Submit Report
            </DialogTitle>
            <DialogDescription>
              Reports are sent to moderation via POST /api/v1/reports.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitReport} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="report-target-type">Target type</Label>
                <select
                  id="report-target-type"
                  value={targetType}
                  onChange={(e) =>
                    setTargetType(e.target.value as ReportTargetType)
                  }
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  {TARGET_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="report-reason">Reason</Label>
                <select
                  id="report-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value as ReportReason)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  {REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="report-target-id">Target UUID</Label>
              <Input
                id="report-target-id"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                placeholder="018d45f0-7b2a-..."
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="report-details">Details (optional)</Label>
              <Textarea
                id="report-details"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe the issue..."
              />
            </div>

            {reportError && (
              <p className="text-xs font-medium text-destructive">
                {reportError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsReportModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingReport}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {isSubmittingReport ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Submit report
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
