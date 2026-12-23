"use client";

import { Flame, Search, TrendingUp } from "lucide-react";

import type { TrendingSearch } from "./use-explore-feed";

interface TrendingSearchesProps {
  items: TrendingSearch[];
  onSelect: (query: string) => void;
  variant?: "sidebar" | "mobile";
}

export default function TrendingSearches({
  items,
  onSelect,
  variant = "sidebar",
}: TrendingSearchesProps) {
  if (variant === "mobile") {
    return (
      <section className="rounded-2xl border border-border bg-card p-3">
        <div className="mb-2 flex items-center gap-2 px-1">
          <Flame size={15} className="text-orange-500" />
          <h2 className="text-sm font-bold text-foreground">
            Trending searches
          </h2>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {items.map((item) => (
            <button
              key={item.query}
              type="button"
              onClick={() => onSelect(item.query)}
              className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-text-hover hover:text-link"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-foreground">Trending searches</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            What anglers are looking for
          </p>
        </div>
        <TrendingUp size={19} className="text-orange-500" />
      </div>

      <div className="space-y-1">
        {items.map((item, index) => (
          <button
            key={item.query}
            type="button"
            onClick={() => onSelect(item.query)}
            className="group flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-text-hover"
          >
            <span className="w-4 shrink-0 text-center text-xs font-bold text-muted-foreground">
              {index + 1}
            </span>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">
                {item.label}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                {item.meta}
              </span>
            </span>

            <Search
              size={14}
              className="shrink-0 text-muted-foreground transition-colors group-hover:text-link"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
