"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import type { PriceHistogramResult } from "@/db/queries/listings";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Drawer, DrawerContent } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { RangeSlider } from "@/components/ui/Slider";
import {
  AMENITIES,
  BUILDING_TYPES,
  CONDITIONS,
  DISPOSITIONS,
  ENERGY_CLASSES,
  OWNERSHIPS,
  type ListingCategory,
  type OfferType,
} from "@/lib/search/schema";
import type { UrlFilterState } from "@/lib/search/url-params";
import {
  AMENITY_LABELS,
  BUILDING_TYPE_LABELS,
  CONDITION_LABELS,
  DISPOSITION_LABELS,
  formatListingCount,
  OWNERSHIP_LABELS,
} from "@/lib/format";

export interface FilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  offerType: OfferType;
  category?: ListingCategory;
  urlState: UrlFilterState;
  totalResults: number;
  histogram: PriceHistogramResult;
  onPatchState: (patch: Partial<UrlFilterState>) => void;
  onClearAll: () => void;
}

export function FilterDrawer({
  open,
  onOpenChange,
  offerType,
  category,
  urlState,
  totalResults,
  histogram,
  onPatchState,
  onClearAll,
}: FilterDrawerProps) {
  const t = useTranslations("search");
  const s = useTranslations("search.sections");

  const [keyword, setKeyword] = React.useState(urlState.q);
  React.useEffect(() => {
    setKeyword(urlState.q);
  }, [urlState.q]);

  const sliderMin = Math.max(0, Math.floor(histogram.min / 1000) * 1000);
  const sliderMax = Math.max(
    sliderMin + (offerType === "rent" ? 5000 : 500_000),
    Math.ceil(histogram.max / 1000) * 1000,
  );
  const sliderStep = offerType === "rent" ? 1000 : 100_000;

  function toggleInArray(
    key: "dispozice" | "stav" | "stavba" | "vlastnictvi" | "penb" | "vybaveni",
    value: string,
  ) {
    const current = urlState[key];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    onPatchState({ [key]: next, strana: 1 });
  }

  function parseOptionalInt(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? Math.round(n) : null;
  }

  const showLandArea = !category || category === "house" || category === "land";

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        title={t("drawerTitle")}
        description={t("drawerDesc")}
        side="right"
        footer={
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="md"
              onClick={() => {
                onClearAll();
                onOpenChange(false);
              }}
            >
              {t("clearFilters")}
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                if (keyword.trim() !== urlState.q) {
                  onPatchState({ q: keyword.trim(), strana: 1 });
                }
                onOpenChange(false);
              }}
            >
              {t("showResults", { count: formatListingCount(totalResults) })}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 pb-4">
          {/* 1. Klíčové slovo & Cena */}
          <section className="space-y-4 rounded-md border border-line-subtle bg-subtle p-4">
            <Input
              label={s("keyword")}
              placeholder={s("keywordPlaceholder")}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onBlur={() => {
                if (keyword.trim() !== urlState.q) {
                  onPatchState({ q: keyword.trim(), strana: 1 });
                }
              }}
            />

            <div className="space-y-3 border-t border-line-subtle pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="section-accent-bar type-small font-bold text-strong">
                  {s("price")}
                </h3>
                {urlState.cenaOd !== null || urlState.cenaDo !== null ? (
                  <button
                    type="button"
                    onClick={() => onPatchState({ cenaOd: null, cenaDo: null, strana: 1 })}
                    className="type-caption text-accent-text hover:underline cursor-pointer"
                  >
                    Zrušit
                  </button>
                ) : null}
              </div>
              <RangeSlider
                min={sliderMin}
                max={sliderMax}
                step={sliderStep}
                histogram={histogram.buckets}
                value={[
                  Math.max(sliderMin, urlState.cenaOd ?? sliderMin),
                  Math.min(sliderMax, urlState.cenaDo ?? sliderMax),
                ]}
                onValueChange={([lo, hi]) =>
                  onPatchState({
                    cenaOd: lo <= sliderMin ? null : lo,
                    cenaDo: hi >= sliderMax ? null : hi,
                    strana: 1,
                  })
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={s("from")}
                  type="number"
                  min={0}
                  placeholder="0"
                  rightAdornment="Kč"
                  value={urlState.cenaOd ?? ""}
                  onChange={(e) =>
                    onPatchState({ cenaOd: parseOptionalInt(e.target.value), strana: 1 })
                  }
                />
                <Input
                  label={s("to")}
                  type="number"
                  min={0}
                  placeholder="Bez limitu"
                  rightAdornment="Kč"
                  value={urlState.cenaDo ?? ""}
                  onChange={(e) =>
                    onPatchState({ cenaDo: parseOptionalInt(e.target.value), strana: 1 })
                  }
                />
              </div>
            </div>
          </section>

          {/* 2. Plocha & Dispozice */}
          <section className="space-y-4 rounded-md border border-line-subtle bg-subtle p-4">
            <div className="space-y-2.5">
              <h3 className="section-accent-bar type-small font-bold text-strong">
                {s("usableArea")}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={s("from")}
                  type="number"
                  min={0}
                  rightAdornment="m²"
                  value={urlState.plochaOd ?? ""}
                  onChange={(e) =>
                    onPatchState({ plochaOd: parseOptionalInt(e.target.value), strana: 1 })
                  }
                />
                <Input
                  label={s("to")}
                  type="number"
                  min={0}
                  rightAdornment="m²"
                  value={urlState.plochaDo ?? ""}
                  onChange={(e) =>
                    onPatchState({ plochaDo: parseOptionalInt(e.target.value), strana: 1 })
                  }
                />
              </div>
            </div>

            {showLandArea ? (
              <div className="space-y-2.5 border-t border-line-subtle pt-3.5">
                <h3 className="section-accent-bar type-small font-bold text-strong">
                  {s("landArea")}
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label={s("from")}
                    type="number"
                    min={0}
                    rightAdornment="m²"
                    value={urlState.pozemekOd ?? ""}
                    onChange={(e) =>
                      onPatchState({ pozemekOd: parseOptionalInt(e.target.value), strana: 1 })
                    }
                  />
                  <Input
                    label={s("to")}
                    type="number"
                    min={0}
                    rightAdornment="m²"
                    value={urlState.pozemekDo ?? ""}
                    onChange={(e) =>
                      onPatchState({ pozemekDo: parseOptionalInt(e.target.value), strana: 1 })
                    }
                  />
                </div>
              </div>
            ) : null}

            <div className="space-y-2.5 border-t border-line-subtle pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="section-accent-bar type-small font-bold text-strong">
                  {s("disposition")}
                </h3>
                {urlState.dispozice.length > 0 ? (
                  <span className="rounded-pill bg-violet-100 px-2 py-0.5 type-caption text-violet-800 tnum">
                    {urlState.dispozice.length}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DISPOSITIONS.map((d) => (
                  <Chip
                    key={d}
                    size="sm"
                    selected={urlState.dispozice.includes(d)}
                    onClick={() => toggleInArray("dispozice", d)}
                  >
                    {DISPOSITION_LABELS[d] ?? d}
                  </Chip>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Vybavení */}
          <section className="space-y-2.5 rounded-md border border-line-subtle bg-subtle p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="section-accent-bar type-small font-bold text-strong">
                {s("amenities")}
              </h3>
              {urlState.vybaveni.length > 0 ? (
                <span className="rounded-pill bg-violet-100 px-2 py-0.5 type-caption text-violet-800 tnum">
                  {urlState.vybaveni.length}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AMENITIES.map((a) => (
                <Chip
                  key={a}
                  size="sm"
                  selected={urlState.vybaveni.includes(a)}
                  onClick={() => toggleInArray("vybaveni", a)}
                >
                  {AMENITY_LABELS[a] ?? a}
                </Chip>
              ))}
            </div>
          </section>

          {/* 4. Stav, typ stavby a energie */}
          <section className="space-y-4 rounded-md border border-line-subtle bg-subtle p-4">
            <div className="space-y-2.5">
              <h3 className="section-accent-bar type-small font-bold text-strong">
                {s("condition")}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {CONDITIONS.map((c) => (
                  <Chip
                    key={c}
                    size="sm"
                    selected={urlState.stav.includes(c)}
                    onClick={() => toggleInArray("stav", c)}
                  >
                    {CONDITION_LABELS[c] ?? c}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-line-subtle pt-3.5">
              <h3 className="section-accent-bar type-small font-bold text-strong">
                {s("buildingType")}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {BUILDING_TYPES.map((b) => (
                  <Chip
                    key={b}
                    size="sm"
                    selected={urlState.stavba.includes(b)}
                    onClick={() => toggleInArray("stavba", b)}
                  >
                    {BUILDING_TYPE_LABELS[b] ?? b}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-line-subtle pt-3.5">
              <h3 className="section-accent-bar type-small font-bold text-strong">{s("penb")}</h3>
              <div className="flex flex-wrap gap-1.5">
                {ENERGY_CLASSES.map((eClass) => (
                  <Chip
                    key={eClass}
                    size="sm"
                    selected={urlState.penb.includes(eClass)}
                    onClick={() => toggleInArray("penb", eClass)}
                  >
                    {eClass}
                  </Chip>
                ))}
              </div>
            </div>
          </section>

          {/* 5. Vlastnictví, patro a dostupnost */}
          <section className="space-y-4 rounded-md border border-line-subtle bg-subtle p-4">
            <div className="space-y-2.5">
              <h3 className="section-accent-bar type-small font-bold text-strong">
                {s("ownership")}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {OWNERSHIPS.map((o) => (
                  <Chip
                    key={o}
                    size="sm"
                    selected={urlState.vlastnictvi.includes(o)}
                    onClick={() => toggleInArray("vlastnictvi", o)}
                  >
                    {OWNERSHIP_LABELS[o] ?? o}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-line-subtle pt-3.5">
              <h3 className="section-accent-bar type-small font-bold text-strong">{s("floor")}</h3>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={s("from")}
                  type="number"
                  value={urlState.patroOd ?? ""}
                  onChange={(e) =>
                    onPatchState({ patroOd: parseOptionalInt(e.target.value), strana: 1 })
                  }
                />
                <Input
                  label={s("to")}
                  type="number"
                  value={urlState.patroDo ?? ""}
                  onChange={(e) =>
                    onPatchState({ patroDo: parseOptionalInt(e.target.value), strana: 1 })
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 border-t border-line-subtle pt-3.5 sm:grid-cols-2">
              <Select
                label={s("furnished")}
                value={urlState.vybaveno ?? "any"}
                onValueChange={(val) =>
                  onPatchState({ vybaveno: val === "any" ? null : val, strana: 1 })
                }
                options={[
                  { value: "any", label: s("furnishedAny") },
                  { value: "yes", label: "Vybaveno" },
                  { value: "partly", label: "Částečně vybaveno" },
                  { value: "no", label: "Nevybaveno" },
                ]}
              />
              <Select
                label={s("age")}
                value={urlState.stari !== null ? String(urlState.stari) : "any"}
                onValueChange={(val) =>
                  onPatchState({ stari: val === "any" ? null : Number(val), strana: 1 })
                }
                options={[
                  { value: "any", label: s("ageAny") },
                  { value: "1", label: s("age1") },
                  { value: "7", label: s("age7") },
                  { value: "30", label: s("age30") },
                ]}
              />
            </div>

            <Input
              label={s("availableFrom")}
              type="date"
              value={urlState.od ?? ""}
              onChange={(e) => onPatchState({ od: e.target.value || null, strana: 1 })}
            />
          </section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
