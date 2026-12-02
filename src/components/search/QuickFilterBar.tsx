"use client";

import { Building, Car, Hammer, Leaf, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import type { UrlFilterState } from "@/lib/search/url-params";
import { cn } from "@/lib/cn";

export interface QuickFilterBarProps {
  urlState: UrlFilterState;
  onPatchState: (patch: Partial<UrlFilterState>) => void;
}

export function QuickFilterBar({ urlState, onPatchState }: QuickFilterBarProps) {
  const t = useTranslations("quickFilters");

  function toggleArrayValue(list: string[], val: string): string[] {
    return list.includes(val) ? list.filter((x) => x !== val) : [...list, val];
  }

  const efficientClasses = ["A", "B", "C"];
  const isEfficientActive = efficientClasses.every((c) => urlState.penb.includes(c));

  const presets = [
    {
      key: "new_build",
      label: t("newBuild"),
      icon: Building,
      active: urlState.stav.includes("new_build"),
      onClick: () =>
        onPatchState({ stav: toggleArrayValue(urlState.stav, "new_build"), strana: 1 }),
    },
    {
      key: "after_renovation",
      label: t("renovated"),
      icon: Hammer,
      active: urlState.stav.includes("after_renovation"),
      onClick: () =>
        onPatchState({ stav: toggleArrayValue(urlState.stav, "after_renovation"), strana: 1 }),
    },
    {
      key: "balcony",
      label: t("balcony"),
      icon: Sun,
      active: urlState.vybaveni.includes("balcony"),
      onClick: () =>
        onPatchState({ vybaveni: toggleArrayValue(urlState.vybaveni, "balcony"), strana: 1 }),
    },
    {
      key: "parking",
      label: t("parking"),
      icon: Car,
      active: urlState.vybaveni.includes("parking"),
      onClick: () =>
        onPatchState({ vybaveni: toggleArrayValue(urlState.vybaveni, "parking"), strana: 1 }),
    },
    {
      key: "penb_abc",
      label: t("efficientPenb"),
      icon: Leaf,
      active: isEfficientActive,
      onClick: () =>
        onPatchState({
          penb: isEfficientActive
            ? urlState.penb.filter((c) => !efficientClasses.includes(c))
            : Array.from(new Set([...urlState.penb, ...efficientClasses])),
          strana: 1,
        }),
    },
  ];

  return (
    <div role="group" aria-label={t("label")} className="mb-3 flex flex-wrap items-center gap-1.5">
      <span className="mr-1 type-caption text-muted">{t("label")}:</span>
      {presets.map((preset) => {
        const Icon = preset.icon;
        return (
          <button
            key={preset.key}
            type="button"
            aria-pressed={preset.active}
            onClick={preset.onClick}
            className={cn(
              "press-scale inline-flex h-8 items-center gap-1.5 rounded-pill border px-3 type-caption cursor-pointer",
              preset.active
                ? "border-violet-200 bg-violet-100 text-violet-800"
                : "border-line bg-surface text-body hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800",
            )}
          >
            <Icon
              className={cn(
                "h-3.5 w-3.5 shrink-0",
                preset.active ? "text-violet-700" : "text-muted",
              )}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{preset.label}</span>
          </button>
        );
      })}
    </div>
  );
}
