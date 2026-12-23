import { apiFetch } from "./client";
import { extractCommunityErrorMessages } from "./communities";

export type ReportTargetType =
  | "POST"
  | "COMMENT"
  | "USER"
  | "SPOT"
  | "PLACE"
  | "COMMUNITY";

export type ReportReason =
  | "SPAM"
  | "HARASSMENT"
  | "INAPPROPRIATE"
  | "MISINFORMATION"
  | "OTHER";

export interface CreateReportRequest {
  target_type: ReportTargetType;
  target_id: string;
  reason: ReportReason | string;
  details?: string | null;
}

export async function submitReport(
  payload: CreateReportRequest,
): Promise<void> {
  const cleanDetails = (payload.details ?? "").trim();
  await apiFetch("/reports", {
    method: "POST",
    body: JSON.stringify({
      target_type: payload.target_type,
      target_id: payload.target_id,
      reason: payload.reason,
      ...(cleanDetails ? { details: cleanDetails } : {}),
    }),
  });
}

export function extractReportErrorMessages(
  err: unknown,
  fallback = "Failed to submit report",
): string[] {
  return extractCommunityErrorMessages(err, fallback);
}
