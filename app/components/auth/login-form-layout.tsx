"use client";

import { ReactNode, useEffect, useRef } from "react";
import gsap from "gsap";
import Image from "next/image";
import Logo from "@/assets/image/logo/logo_black_500px.png";
import { prefersReducedMotion } from "@/lib/gsap";

interface AuthLayoutProps {
  children: ReactNode;
  visual?: boolean;
}

export default function LoginFormLayout({
  children,
  visual = true,
}: AuthLayoutProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: {
          ease: "power2.out",
          force3D: true,
        },
      });

      timeline
        .from(".auth-brand", {
          y: -12,
          opacity: 0,
          duration: 0.4,
          clearProps: "transform,opacity",
        })
        .from(
          ".auth-content",
          {
            y: 14,
            opacity: 0,
            duration: 0.45,
            clearProps: "transform,opacity",
          },
          "-=0.2",
        )
        .from(
          ".auth-visual",
          {
            opacity: 0,
            duration: 0.5,
            clearProps: "opacity",
          },
          "-=0.35",
        );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <main
      ref={containerRef}
      className="min-h-dvh overflow-x-hidden bg-background text-foreground"
    >
      <div
        className={`
          mx-auto min-h-dvh max-w-[1500px]
          ${
            visual
              ? "grid lg:grid-cols-[0.85fr_1.15fr]"
              : "flex items-center justify-center"
          }
        `}
      >
        {/* FORM AREA */}
        <section
          className={`
            relative flex min-h-dvh flex-col
            px-4 py-6 sm:px-10 lg:px-14 xl:px-20
            ${visual ? "bg-card" : ""}
          `}
        >
          <div className="auth-brand flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-card-section border border-border">
              <Image
                src={Logo}
                alt="Fishman logo"
                width={22}
                height={22}
                className="object-contain dark:invert"
              />
            </div>

            <div>
              <p className="font-bold tracking-tight text-foreground">
                Fishman
              </p>

              <p className="text-[11px] text-muted-foreground">
                Fish · Explore · Connect
              </p>
            </div>
          </div>

          <div className="auth-content flex flex-1 items-center justify-center">
            <div className="w-full max-w-md py-8 sm:py-10">{children}</div>
          </div>
        </section>

        {/* VISUAL */}
        {visual && (
          <section className="auth-visual relative hidden min-h-dvh overflow-hidden bg-[#0B2937] lg:block">
            {/* BACKGROUND */}
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage:
                  "url(https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1800&q=85)",
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-br from-[#0B2937]/90 via-[#123C50]/70 to-[#16708C]/55" />

            {/* CONTENT */}
            <div className="relative flex min-h-dvh flex-col justify-between p-10 xl:p-14">
              <div className="ml-auto rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm">
                #FishingCommunity
              </div>

              <div className="max-w-xl">
                <div className="mb-8 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-sm backdrop-blur-sm">
                  <Image
                    src={Logo}
                    alt="Fishman"
                    width={32}
                    height={32}
                    className="invert object-contain"
                  />
                </div>

                <p className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-[#9EEAFF]">
                  Welcome to Fishman
                </p>

                <h2 className="text-4xl font-bold leading-tight tracking-tight text-white xl:text-6xl">
                  Every cast has
                  <br />
                  <span className="text-[#9EEAFF]">a story.</span>
                </h2>

                <p className="mt-6 max-w-lg text-sm leading-7 text-white/80 xl:text-base">
                  Connect with fellow anglers, discover verified fishing spots,
                  and share the catch that made your day unforgettable.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs text-white backdrop-blur-sm">
                    Angler Community
                  </div>

                  <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs text-white backdrop-blur-sm">
                    Fishing Spots Map
                  </div>

                  <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs text-white backdrop-blur-sm">
                    Catch Logbook
                  </div>
                </div>
              </div>

              <p className="text-xs text-white/60">
                © 2026 Fishman · Built for people who love the water.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
