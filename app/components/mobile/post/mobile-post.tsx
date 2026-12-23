"use client";

import { useLayoutEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import CreatePost from "@/app/components/shared/post/create-post";
import { prefersReducedMotion } from "@/lib/gsap";

export interface MobilePostProps {
  onClose?: () => void;
  onSubmit?: () => void;
}

export default function MobilePost({ onClose, onSubmit }: MobilePostProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".mobile-post-shell", {
        y: 10,
        opacity: 0,
        duration: 0.3,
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
      className="min-h-dvh overflow-x-hidden bg-background text-foreground"
    >
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-navigation/95 px-3 backdrop-blur-md">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-11 w-11 rounded-full text-muted-foreground"
          onClick={() => (onClose ? onClose() : router.back())}
          aria-label="Close post"
        >
          <X size={20} />
        </Button>

        <div className="text-center">
          <p className="text-sm font-semibold leading-none text-foreground">
            New Catch
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Share your fishing story
          </p>
        </div>

        <div className="w-11" aria-hidden="true" />
      </header>

      <section className="mobile-post-shell mx-auto max-w-xl px-3 py-4">
        <CreatePost
          onPostCreated={() => {
            if (onSubmit) {
              onSubmit();
            } else {
              router.push("/feed");
            }
          }}
        />
      </section>
    </main>
  );
}
