"use client";

import Link from "next/link";
import Image from "next/image";
import { Bell, Settings } from "lucide-react";

import Logo from "@/assets/image/logo/logo_black_500px.png";

export default function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-navigation/95 px-4 py-2.5 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/feed"
          className="flex min-h-11 items-center gap-2.5 rounded-xl pr-2"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card-section">
            <Image
              src={Logo}
              alt="Fishman logo"
              width={20}
              height={20}
              className="object-contain dark:invert"
            />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">
            Fishman
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="flex h-11 w-11 items-center justify-center rounded-full text-tinactive transition-colors hover:bg-text-hover hover:text-foreground"
          >
            <Bell size={19} />
          </Link>

          <Link
            href="/settings"
            aria-label="Settings"
            className="flex h-11 w-11 items-center justify-center rounded-full text-tinactive transition-colors hover:bg-text-hover hover:text-foreground"
          >
            <Settings size={19} />
          </Link>
        </div>
      </div>
    </header>
  );
}
