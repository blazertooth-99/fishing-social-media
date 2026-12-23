"use client";

import DesktopCommunity from "@/app/components/desktop/community/desktop-community";
import MobileCommunity from "@/app/components/mobile/community/mobile-community";
import CreateCommunityDialog from "@/app/components/shared/community/create-community-dialog";
import HashtagPostsDialog from "@/app/components/shared/community/hashtag-posts-dialog";
import { useCommunitiesHub } from "@/app/components/shared/community/use-communities-hub";

export default function CommunityController() {
  const hub = useCommunitiesHub();

  return (
    <>
      <div className="hidden md:block">
        <DesktopCommunity hub={hub} />
      </div>

      <div className="block md:hidden">
        <MobileCommunity hub={hub} />
      </div>

      <CreateCommunityDialog
        open={hub.createOpen}
        onOpenChange={hub.setCreateOpen}
        onCommunityCreated={hub.handleCommunityCreated}
      />

      <HashtagPostsDialog
        tag={hub.activeHashtag}
        open={Boolean(hub.activeHashtag)}
        onOpenChange={(open) => {
          if (!open) hub.setActiveHashtag(null);
        }}
      />
    </>
  );
}
