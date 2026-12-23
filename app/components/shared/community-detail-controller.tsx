"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import DesktopCommunityDetail from "@/app/components/desktop/community/desktop-community-detail";
import MobileCommunityDetail from "@/app/components/mobile/community/mobile-community-detail";
import CreateCommunityEventDialog from "@/app/components/shared/community/create-community-event-dialog";
import HashtagPostsDialog from "@/app/components/shared/community/hashtag-posts-dialog";
import ReportDialog, {
  type ReportTarget,
} from "@/app/components/shared/community/report-dialog";
import { useCommunityDetail } from "@/app/components/shared/community/use-community-detail";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function CommunityDetailController({ slug }: { slug: string }) {
  const detail = useCommunityDetail(slug);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  async function handleConfirmLeave() {
    await detail.handleLeave();
    setLeaveConfirmOpen(false);
  }

  return (
    <>
      <div className="hidden md:block">
        <DesktopCommunityDetail
          detail={detail}
          onOpenCreateEvent={() => setCreateEventOpen(true)}
          onOpenReport={(target) => setReportTarget(target)}
          onSelectHashtag={(tag) => setActiveHashtag(tag)}
          onRequestLeave={() => setLeaveConfirmOpen(true)}
        />
      </div>

      <div className="block md:hidden">
        <MobileCommunityDetail
          detail={detail}
          onOpenCreateEvent={() => setCreateEventOpen(true)}
          onOpenReport={(target) => setReportTarget(target)}
          onSelectHashtag={(tag) => setActiveHashtag(tag)}
          onRequestLeave={() => setLeaveConfirmOpen(true)}
        />
      </div>

      {detail.community && (
        <CreateCommunityEventDialog
          open={createEventOpen}
          onOpenChange={setCreateEventOpen}
          communityIdOrSlug={detail.community.slug || detail.community.id}
          communityName={detail.community.name}
          onEventCreated={detail.handleEventCreated}
        />
      )}

      <ReportDialog
        target={reportTarget}
        open={Boolean(reportTarget)}
        onOpenChange={(open) => {
          if (!open) setReportTarget(null);
        }}
      />

      <HashtagPostsDialog
        tag={activeHashtag}
        open={Boolean(activeHashtag)}
        onOpenChange={(open) => {
          if (!open) setActiveHashtag(null);
        }}
      />

      <Dialog open={leaveConfirmOpen} onOpenChange={setLeaveConfirmOpen}>
        <DialogContent className="rounded-2xl border border-border bg-card text-foreground sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Leave {detail.community?.name ?? "this community"}?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              You can rejoin anytime if the community is public.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLeaveConfirmOpen(false)}
              disabled={detail.membershipLoading}
              className="min-h-11 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
            >
              Stay
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmLeave()}
              disabled={detail.membershipLoading}
              className="min-h-11 gap-1.5 rounded-xl bg-destructive text-xs font-semibold text-white hover:bg-destructive/90"
            >
              {detail.membershipLoading && (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              )}
              Leave community
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
