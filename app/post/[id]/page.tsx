import PostDetailView from "@/app/components/shared/post/post-detail-view";

interface PostDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ comment?: string; highlight?: string }>;
}

export default async function PostDetailPage({
  params,
  searchParams,
}: PostDetailPageProps) {
  const { id } = await params;
  const resolvedSearch = await searchParams;

  return (
    <PostDetailView
      key={id}
      postId={id}
      requestedCommentId={resolvedSearch.comment ?? null}
      highlightRecentComment={resolvedSearch.highlight === "1"}
    />
  );
}
