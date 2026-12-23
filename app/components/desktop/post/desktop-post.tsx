"use client";

import { useLayoutEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import CreatePost from "@/app/components/shared/post/create-post";
import DesktopSidebar from "@/app/components/desktop/desktop-sidebar";
import { prefersReducedMotion } from "@/lib/gsap";

export default function DesktopPost() {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".post-shell", {
        y: 12,
        opacity: 0,
        duration: 0.35,
        ease: "power2.out",
        force3D: true,
        clearProps: "transform,opacity",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <main
      ref={containerRef}
      className="min-h-screen bg-background text-foreground"
    >
      <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,680px)] xl:gap-8">
        <aside className="rounded-2xl border border-border bg-navigation">
          <DesktopSidebar />
        </aside>

        <section className="post-shell min-w-0">
          <div className="mx-auto max-w-[640px] space-y-4">
            <header className="flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
                aria-label="Go back"
                className="h-10 w-10 rounded-full hover:bg-text-hover"
              >
                <ArrowLeft size={19} />
              </Button>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  New Catch Post
                </h1>
                <p className="text-xs text-muted-foreground">
                  Add caption, photos, and fishing location
                </p>
              </div>
            </header>

            <CreatePost onPostCreated={() => router.push("/feed")} />
          </div>
        </section>
      </div>
    </main>
  );
}
