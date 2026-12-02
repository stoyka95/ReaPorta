"use client";

import * as React from "react";
import { Check, Scale } from "lucide-react";
import { useTranslations } from "next-intl";
import { useToast } from "@/components/ui/Toast";
import { useCompareListings, type CompareListingItem } from "@/lib/compare-store";
import { cn } from "@/lib/cn";

export interface CompareButtonProps {
  item: CompareListingItem;
  variant?: "icon" | "pill";
  className?: string;
}

export function CompareButton({ item, variant = "icon", className }: CompareButtonProps) {
  const t = useTranslations("compare");
  const { push } = useToast();
  const { isCompared, toggleItem } = useCompareListings();
  const [popKey, setPopKey] = React.useState(0);
  const active = isCompared(item.id);

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleItem(item);
    if (res.status === "limit_reached") {
      push({ tone: "info", title: t("limitReached") });
      return;
    }
    setPopKey((k) => k + 1);
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={active}
        className={cn(
          "press-scale inline-flex h-8.5 items-center gap-1.5 rounded-pill border px-3 type-caption font-medium cursor-pointer",
          active
            ? "border-violet-200 bg-violet-100 text-violet-800"
            : "border-line bg-surface text-body hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800",
          className,
        )}
      >
        {active ? (
          <Check
            key={popKey}
            className={cn("h-3.5 w-3.5 text-accent-text", popKey > 0 && "heart-pop")}
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : (
          <Scale className="h-3.5 w-3.5 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
        )}
        <span>{active ? t("inCompare") : t("buttonShort")}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? t("remove") : t("add")}
      title={active ? t("remove") : t("add")}
      className={cn(
        "glass-3 press-scale inline-flex h-8.5 w-8.5 items-center justify-center rounded-pill hover:scale-105 cursor-pointer",
        active ? "bg-violet-600 text-on-accent" : "text-strong hover:text-accent-text",
        className,
      )}
    >
      <Scale
        key={popKey}
        className={cn("h-4 w-4", popKey > 0 && "heart-pop")}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </button>
  );
}
