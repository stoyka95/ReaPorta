"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { PriceHistogramResult } from "@/db/queries/listings";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Combobox, type ComboboxOption } from "@/components/ui/Combobox";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/Popover";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { RangeSlider } from "@/components/ui/Slider";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/components/auth/SessionProvider";
import { DISPOSITIONS, type ListingCategory, type OfferType } from "@/lib/search/schema";
import type { UrlFilterState } from "@/lib/search/url-params";
import {
  CATEGORY_LABELS,
  DISPOSITION_LABELS,
  formatListingCount,
  formatShortPrice,
  LOCATION_TYPE_LABELS,
  OFFER_LABELS,
} from "@/lib/format";

interface SuggestApiItem {
  id: number;
  name: string;
  type: "kraj" | "okres" | "obec" | "cast";
  slug: string;
  fullSlug: string;
  listingCount: number;
  parentName: string | null;
}

export interface FilterBarProps {
  offerType: OfferType;
  category?: ListingCategory;
  pathLocationName?: string | null;
  pathLocationFullSlug?: string | null;
  urlState: UrlFilterState;
  activeFilterCount: number;
  histogram: PriceHistogramResult;
  onOfferChange: (nextOffer: OfferType) => void;
  onCategoryChange: (nextCategory: string) => void;
  onAddLocation: (fullSlug: string) => void;
  onRemovePathLocation: () => void;
  onPatchState: (patch: Partial<UrlFilterState>) => void;
  onOpenDrawer: () => void;
}

export function FilterBar({
  offerType,
  category,
  pathLocationName,
  pathLocationFullSlug,
  urlState,
  activeFilterCount,
  histogram,
  onOfferChange,
  onCategoryChange,
  onAddLocation,
  onRemovePathLocation,
  onPatchState,
  onOpenDrawer,
}: FilterBarProps) {
  const t = useTranslations("search");
  const tHome = useTranslations("home");
  const { user } = useSession();
  const { push } = useToast();

  const [locQuery, setLocQuery] = React.useState("");
  const [suggestions, setSuggestions] = React.useState<ComboboxOption[]>([]);
  const [locLoading, setLocLoading] = React.useState(false);

  const [priceOpen, setPriceOpen] = React.useState(false);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [saveName, setSaveName] = React.useState("");
  const [saveFrequency, setSaveFrequency] = React.useState<"instant" | "daily" | "weekly" | "off">(
    "daily",
  );
  const [saveSubmitting, setSaveSubmitting] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [draftPriceMin, setDraftPriceMin] = React.useState<string>(
    urlState.cenaOd !== null ? String(urlState.cenaOd) : "",
  );
  const [draftPriceMax, setDraftPriceMax] = React.useState<string>(
    urlState.cenaDo !== null ? String(urlState.cenaDo) : "",
  );

  const defaultSearchName = React.useMemo(() => {
    const categoryLabel = category ? CATEGORY_LABELS[category]?.toLowerCase() : "nemovitosti";
    const parts = [
      OFFER_LABELS[offerType],
      categoryLabel ?? "nemovitosti",
      pathLocationName ?? null,
    ].filter(Boolean);
    return parts.join(" · ");
  }, [offerType, category, pathLocationName]);

  React.useEffect(() => {
    if (saveOpen && !saveName) {
      setSaveName(defaultSearchName);
    }
  }, [saveOpen, saveName, defaultSearchName]);

  async function handleSaveSearch(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSubmitting(true);
    try {
      const locations = [...(pathLocationFullSlug ? [pathLocationFullSlug] : []), ...urlState.loc];
      const params: Record<string, unknown> = {
        offerType,
        ...(category ? { category } : {}),
        locations,
        ...(urlState.cenaOd !== null ? { priceMin: urlState.cenaOd } : {}),
        ...(urlState.cenaDo !== null ? { priceMax: urlState.cenaDo } : {}),
        ...(urlState.plochaOd !== null ? { usableAreaMin: urlState.plochaOd } : {}),
        ...(urlState.plochaDo !== null ? { usableAreaMax: urlState.plochaDo } : {}),
        ...(urlState.dispozice.length > 0 ? { dispositions: urlState.dispozice } : {}),
        ...(urlState.vybaveni.length > 0 ? { amenities: urlState.vybaveni } : {}),
        ...(urlState.q ? { q: urlState.q } : {}),
      };

      const res = await fetch("/api/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: saveName.trim() || defaultSearchName,
          frequency: saveFrequency,
          params,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSaveError(data.error ?? "Hledání se nepodařilo uložit.");
        return;
      }
      setSaveOpen(false);
      setSaveName("");
      push({
        tone: "success",
        title: "Hledání uloženo",
        description: "Spravovat jej můžete v sekci Uložená hledání.",
      });
    } catch {
      setSaveError("Něco se nepovedlo. Zkuste to prosím znovu.");
    } finally {
      setSaveSubmitting(false);
    }
  }

  React.useEffect(() => {
    setDraftPriceMin(urlState.cenaOd !== null ? String(urlState.cenaOd) : "");
    setDraftPriceMax(urlState.cenaDo !== null ? String(urlState.cenaDo) : "");
  }, [urlState.cenaOd, urlState.cenaDo]);

  React.useEffect(() => {
    const trimmed = locQuery.trim();
    if (!trimmed) {
      setSuggestions([]);
      setLocLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLocLoading(true);
      try {
        const res = await fetch(`/api/locations/suggest?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { items: SuggestApiItem[] };
        setSuggestions(
          data.items.map((item) => ({
            value: item.fullSlug,
            label: item.name,
            meta: item.parentName ?? LOCATION_TYPE_LABELS[item.type] ?? item.type,
            badge: formatListingCount(item.listingCount),
          })),
        );
      } catch {
        // aborted
      } finally {
        setLocLoading(false);
      }
    }, 150);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [locQuery]);

  const sliderMin = Math.max(0, Math.floor(histogram.min / 1000) * 1000);
  const sliderMax = Math.max(
    sliderMin + (offerType === "rent" ? 5000 : 500_000),
    Math.ceil(histogram.max / 1000) * 1000,
  );
  const sliderStep = offerType === "rent" ? 1000 : 100_000;
  const currentSliderMin = Math.max(sliderMin, Number(draftPriceMin) || sliderMin);
  const currentSliderMax = Math.min(sliderMax, Number(draftPriceMax) || sliderMax);

  function applyPrice() {
    const minVal = draftPriceMin.trim() ? Math.max(0, Math.round(Number(draftPriceMin))) : null;
    const maxVal = draftPriceMax.trim() ? Math.max(0, Math.round(Number(draftPriceMax))) : null;
    onPatchState({
      cenaOd: Number.isFinite(minVal) ? minVal : null,
      cenaDo: Number.isFinite(maxVal) ? maxVal : null,
      strana: 1,
    });
    setPriceOpen(false);
  }

  function toggleDisposition(disp: string) {
    const exists = urlState.dispozice.includes(disp);
    const next = exists
      ? urlState.dispozice.filter((d) => d !== disp)
      : [...urlState.dispozice, disp];
    onPatchState({ dispozice: next, strana: 1 });
  }

  const priceButtonLabel =
    urlState.cenaOd !== null || urlState.cenaDo !== null
      ? `${urlState.cenaOd !== null ? formatShortPrice(urlState.cenaOd) : "0"} – ${urlState.cenaDo !== null ? formatShortPrice(urlState.cenaDo) : "∞"}`
      : t("priceButton");

  const dispButtonLabel =
    urlState.dispozice.length > 0
      ? `${t("dispositionButton")} (${urlState.dispozice.length})`
      : t("dispositionButton");

  const categorySelectValue =
    category === "flat"
      ? "byty"
      : category === "house"
        ? "domy"
        : category === "land"
          ? "pozemky"
          : category === "commercial"
            ? "komercni"
            : category === "other"
              ? "ostatni"
              : "vse";

  const [optimisticOffer, setOptimisticOffer] = React.useState<"sale" | "rent">(offerType);

  React.useEffect(() => {
    setOptimisticOffer(offerType);
  }, [offerType]);

  return (
    <section
      aria-label="Filtry vyhledávání"
      className="glass-1 sticky top-12 sm:top-14 z-30 border-b border-line-subtle"
    >
      <div className="mx-auto max-w-[1536px] px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          {/* Prodej / Pronájem */}
          <SegmentedControl
            size="md"
            shape="rounded"
            ariaLabel={t("offerLabel")}
            value={optimisticOffer}
            onChange={(next) => {
              setOptimisticOffer(next);
              onOfferChange(next);
            }}
            options={[
              { value: "sale", label: "Prodej" },
              { value: "rent", label: "Pronájem" },
            ]}
          />

          {/* Kategorie */}
          <div className="w-36 sm:w-40">
            <Select
              ariaLabel={t("categoryLabel")}
              value={categorySelectValue}
              onValueChange={onCategoryChange}
              options={[
                { value: "vse", label: t("allCategories") },
                { value: "byty", label: tHome("categories.flat") },
                { value: "domy", label: tHome("categories.house") },
                { value: "pozemky", label: tHome("categories.land") },
                { value: "komercni", label: tHome("categories.commercial") },
                { value: "ostatni", label: tHome("categories.other") },
              ]}
            />
          </div>

          {/* Lokalita */}
          <div className="min-w-48 flex-1 sm:max-w-72">
            <Combobox
              ariaLabel="Přidat lokalitu"
              placeholder={pathLocationName ?? t("locationPlaceholder")}
              value={locQuery}
              onChange={setLocQuery}
              options={suggestions}
              loading={locLoading}
              onSelect={(opt) => {
                onAddLocation(opt.value);
                setLocQuery("");
              }}
            />
          </div>

          <span className="hidden h-6 w-px bg-line lg:block" aria-hidden="true" />

          {/* Popover Cena s histogramem */}
          <Popover open={priceOpen} onOpenChange={setPriceOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="secondary"
                size="md"
                rightIcon={<ChevronDown className="h-4 w-4 text-muted" />}
                className={
                  urlState.cenaOd !== null || urlState.cenaDo !== null
                    ? "border-violet-200 bg-violet-100 text-violet-800"
                    : ""
                }
              >
                {priceButtonLabel}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 sm:w-96 space-y-4">
              <p className="type-small font-bold text-strong">{t("priceTitle")}</p>
              <RangeSlider
                min={sliderMin}
                max={sliderMax}
                step={sliderStep}
                histogram={histogram.buckets}
                value={[
                  Math.min(currentSliderMin, currentSliderMax),
                  Math.max(currentSliderMin, currentSliderMax),
                ]}
                onValueChange={([lo, hi]) => {
                  setDraftPriceMin(lo <= sliderMin ? "" : String(lo));
                  setDraftPriceMax(hi >= sliderMax ? "" : String(hi));
                }}
                ariaLabelMin={t("priceFrom")}
                ariaLabelMax={t("priceTo")}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={t("priceFrom")}
                  type="number"
                  min={0}
                  step={sliderStep}
                  value={draftPriceMin}
                  onChange={(e) => setDraftPriceMin(e.target.value)}
                  placeholder="0"
                />
                <Input
                  label={t("priceTo")}
                  type="number"
                  min={0}
                  step={sliderStep}
                  value={draftPriceMax}
                  onChange={(e) => setDraftPriceMax(e.target.value)}
                  placeholder="Bez limitu"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDraftPriceMin("");
                    setDraftPriceMax("");
                    onPatchState({ cenaOd: null, cenaDo: null, strana: 1 });
                    setPriceOpen(false);
                  }}
                >
                  {t("clearFilters")}
                </Button>
                <Button variant="primary" size="sm" onClick={applyPrice}>
                  {t("apply")}
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Dispozice (pro byty, domy nebo vše) */}
          {category !== "land" && category !== "commercial" && category !== "other" ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="secondary"
                  size="md"
                  rightIcon={<ChevronDown className="h-4 w-4 text-muted" />}
                  className={
                    urlState.dispozice.length > 0
                      ? "border-violet-200 bg-violet-100 text-violet-800"
                      : ""
                  }
                >
                  {dispButtonLabel}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 space-y-3">
                <p className="type-small font-bold text-strong">{t("dispositionTitle")}</p>
                <div className="flex flex-wrap gap-2">
                  {DISPOSITIONS.map((d) => (
                    <Chip
                      key={d}
                      size="sm"
                      selected={urlState.dispozice.includes(d)}
                      onClick={() => toggleDisposition(d)}
                    >
                      {DISPOSITION_LABELS[d] ?? d}
                    </Chip>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          ) : null}

          {/* Tlačítko Další filtry */}
          <Button
            variant="secondary"
            size="md"
            leftIcon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />}
            onClick={onOpenDrawer}
            className={
              activeFilterCount > 0 ? "border-violet-200 bg-violet-100 text-violet-800" : ""
            }
          >
            <span>{t("moreFilters")}</span>
            {activeFilterCount > 0 ? (
              <Badge variant="new" className="ml-1">
                {activeFilterCount}
              </Badge>
            ) : null}
          </Button>

          {/* Uložit hledání (AC-2.8 / QA B6) */}
          <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="md"
                leftIcon={<Bookmark className="h-4 w-4" strokeWidth={1.75} />}
                className="ml-auto"
              >
                <span className="hidden xl:inline">{t("saveSearch")}</span>
              </Button>
            </DialogTrigger>
            {user ? (
              <DialogContent
                title={t("saveSearchTitle")}
                description="Nastavte název a frekvenci e-mailových upozornění na nové nabídky."
              >
                <form onSubmit={handleSaveSearch} className="space-y-4">
                  <Input
                    label="Název hledání"
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="Např. Prodej bytů v Brně do 7 mil."
                    required
                  />
                  <Select
                    label="Frekvence upozornění"
                    value={saveFrequency}
                    onValueChange={(v) =>
                      setSaveFrequency(v as "instant" | "daily" | "weekly" | "off")
                    }
                    options={[
                      { value: "instant", label: "Ihned" },
                      { value: "daily", label: "Denně" },
                      { value: "weekly", label: "Týdně" },
                      { value: "off", label: "Vypnuto" },
                    ]}
                  />
                  {saveError ? (
                    <p role="alert" className="type-small text-danger">
                      {saveError}
                    </p>
                  ) : null}
                  <div className="flex justify-end gap-2">
                    <DialogClose asChild>
                      <Button type="button" variant="ghost">
                        Zrušit
                      </Button>
                    </DialogClose>
                    <Button type="submit" variant="primary" loading={saveSubmitting}>
                      Uložit hledání
                    </Button>
                  </div>
                </form>
              </DialogContent>
            ) : (
              <DialogContent title={t("saveSearchTitle")} description={t("saveSearchAuthNotice")}>
                <div className="flex justify-end gap-2">
                  <DialogClose asChild>
                    <Button variant="ghost">Zavřít</Button>
                  </DialogClose>
                  <Button variant="primary" asChild onClick={() => setSaveOpen(false)}>
                    <Link
                      href={`/prihlaseni?next=${encodeURIComponent(
                        typeof window !== "undefined"
                          ? `${window.location.pathname}${window.location.search}`
                          : "/prodej/vse",
                      )}`}
                    >
                      Přihlásit se
                    </Link>
                  </Button>
                </div>
              </DialogContent>
            )}
          </Dialog>
        </div>

        {/* Aktivní lokality */}
        {pathLocationName || urlState.loc.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {pathLocationName ? (
              <button
                type="button"
                onClick={onRemovePathLocation}
                className="inline-flex h-8 items-center gap-1.5 rounded-pill border border-violet-200 bg-violet-100 px-3 type-caption text-violet-800 hover:bg-violet-200 cursor-pointer"
              >
                <span>{pathLocationName}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            {urlState.loc.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() =>
                  onPatchState({
                    loc: urlState.loc.filter((item) => item !== slug),
                    strana: 1,
                  })
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-pill border border-violet-200 bg-violet-100 px-3 type-caption text-violet-800 hover:bg-violet-200 cursor-pointer"
              >
                <span>{slug.split("/").pop()}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
