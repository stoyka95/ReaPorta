"use client";

import * as React from "react";
import {
  Bus,
  GraduationCap,
  HeartPulse,
  MapPinned,
  ShoppingBag,
  Sparkles,
  TrainFront,
  TramFront,
  Trees,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { formatPrice, formatPricePerM2 } from "@/lib/format";
import type { PriceValuationResult } from "@/lib/valuation/estimate";
import type { PoiCategory } from "@/lib/valuation/nearby-poi";

export interface PriceValuationCardProps {
  listingId: string;
  priceUnit: "total" | "per_month" | "per_m2_month";
  initialValuation: PriceValuationResult;
}

const POI_META: Record<
  PoiCategory,
  { label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }
> = {
  metro: { label: "Metro", icon: TrainFront },
  tram: { label: "Tramvaj", icon: TramFront },
  bus: { label: "Autobus", icon: Bus },
  shop: { label: "Obchody", icon: ShoppingBag },
  health: { label: "Poliklinika / lékárna", icon: HeartPulse },
  school: { label: "Škola / školka", icon: GraduationCap },
  park: { label: "Park / zeleň", icon: Trees },
};

const POI_ORDER: PoiCategory[] = ["metro", "tram", "bus", "shop", "health", "school", "park"];

export function PriceValuationCard({
  listingId,
  priceUnit,
  initialValuation,
}: PriceValuationCardProps) {
  const [valuation, setValuation] = React.useState<PriceValuationResult>(initialValuation);
  const [loadingOsm, setLoadingOsm] = React.useState(initialValuation.poi.source !== "osm");

  // Na pozadí dotáhneme živá mapová data z OpenStreetMap Overpass API, pokud ještě nejsou v cache
  React.useEffect(() => {
    if (initialValuation.poi.source === "osm") return;
    let active = true;
    const controller = new AbortController();

    fetch(`/api/listings/${listingId}/valuation`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PriceValuationResult | null) => {
        if (active && data && data.available) {
          setValuation(data);
        }
      })
      .catch(() => {
        // Při výpadku OSM zůstává výchozí serverový odhad
      })
      .finally(() => {
        if (active) setLoadingOsm(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [listingId, initialValuation.poi.source]);

  const verdictConfig =
    valuation.verdict === "low"
      ? {
          title: "Výhodná cena v této lokalitě",
          badge: "Nízká cena",
          badgeCls: "bg-success-bg text-success",
          icon: TrendingDown,
        }
      : valuation.verdict === "high"
        ? {
            title: "Vyšší cena oproti odhadu v lokalitě",
            badge: "Nadprůměrná cena",
            badgeCls: "bg-warning-bg text-warning",
            icon: TrendingUp,
          }
        : {
            title: "Férová tržní cena pro tuto lokalitu",
            badge: "Férová cena",
            badgeCls: "bg-violet-100 text-violet-800",
            icon: CheckCircle2,
          };

  const VerdictIcon = verdictConfig.icon;
  const diffSign = valuation.diffPercent > 0 ? "+" : "";
  const absDiffPercent = Math.abs(valuation.diffPercent).toFixed(1).replace(".", ",");
  const diffDirectionText =
    valuation.diffPercent < 0
      ? `o ${absDiffPercent} % (${formatPrice(Math.abs(valuation.diffAmount))}) pod odhadem`
      : valuation.diffPercent > 0
        ? `o ${absDiffPercent} % (${formatPrice(Math.abs(valuation.diffAmount))}) nad odhadem`
        : "přesně na úrovni odhadu trhu";

  const visiblePois = POI_ORDER.map((cat) => ({
    cat,
    item: valuation.poi.nearest[cat],
    count: valuation.poi.counts[cat],
  })).filter((entry) => Boolean(entry.item));

  return (
    <Card id="price-valuation" padding="md" className="scroll-mt-24 space-y-4">
      {/* Hlavička a hlavní verdikt */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="section-accent-bar type-h3 text-strong">
            Odhad tržní ceny & vybavenost v okolí
          </h2>
          <p className="type-caption text-muted">
            Porovnání s {valuation.comparablesCount} nabídkami v oblasti{" "}
            <strong className="font-bold text-body">{valuation.areaScopeLabel}</strong> (medián{" "}
            <span className="tnum">{formatPricePerM2(valuation.areaMedianPricePerM2)}</span>)
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-pill px-3 py-1 type-caption font-bold tnum",
            verdictConfig.badgeCls,
          )}
        >
          <VerdictIcon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span>
            {verdictConfig.badge} ({diffSign}
            {String(valuation.diffPercent).replace(".", ",")} %)
          </span>
        </span>
      </div>

      {/* Hlavní srovnávací box + vizuální cenový teploměr */}
      <div className="rounded-md border border-line-subtle bg-subtle p-3.5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="type-small font-bold text-strong">{verdictConfig.title}</p>
            <p className="type-caption text-body tnum">
              Nabídková cena je <strong className="text-strong">{diffDirectionText}</strong>.
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="type-caption text-muted">Odhadovaná tržní cena</p>
            <p className="type-price text-violet-900 tnum">
              {formatPrice(valuation.estimatedPrice, priceUnit)}
            </p>
            <p className="type-caption text-muted tnum">
              Rozpětí {formatPrice(valuation.rangeLow, priceUnit)} –{" "}
              {formatPrice(valuation.rangeHigh, priceUnit)}
            </p>
          </div>
        </div>

        {/* Vizuální ukazatel Nízká / Férová / Vysoká */}
        <div className="space-y-1.5 pt-1">
          <div className="relative h-2.5 w-full overflow-visible rounded-pill bg-line-subtle">
            <div className="grid h-full w-full grid-cols-3 overflow-hidden rounded-pill">
              <div className="bg-success-bg border-r border-surface" />
              <div className="bg-violet-200/80 border-r border-surface" />
              <div className="bg-warning-bg" />
            </div>
            <div
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-surface bg-accent shadow-card transition-[left] duration-300 ease-out"
              style={{ left: `${valuation.gaugePosition}%` }}
              role="img"
              aria-label={`Pozice ceny vůči odhadu trhu: ${verdictConfig.badge}`}
            />
          </div>
          <div className="flex items-center justify-between type-caption text-muted">
            <span>Výhodná (nízká)</span>
            <span>Férové tržní rozpětí</span>
            <span>Nadprůměrná (vysoká)</span>
          </div>
        </div>
      </div>

      {/* Rozpis faktorů výpočtu */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 type-caption font-bold text-strong">
          <Sparkles className="h-3.5 w-3.5 text-accent-text" strokeWidth={2} aria-hidden="true" />
          <span>Co ovlivnilo odhad ceny</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {valuation.factors.map((factor) => (
            <div
              key={factor.key}
              className="flex items-center justify-between gap-2 rounded-md border border-line-subtle bg-surface px-3 py-2"
            >
              <div className="min-w-0">
                <p className="type-caption font-bold text-strong">{factor.label}</p>
                <p className="truncate type-caption text-muted">{factor.detail}</p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-pill px-2 py-0.5 type-caption font-bold tnum",
                  factor.impactPercent > 0
                    ? "bg-violet-50 text-violet-800"
                    : factor.impactPercent < 0
                      ? "bg-warning-bg text-warning"
                      : "bg-subtle text-muted",
                )}
              >
                {factor.impactPercent > 0 ? "+" : ""}
                {String(factor.impactPercent).replace(".", ",")} %
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Občanská vybavenost a doprava v okolí z mapy */}
      <div className="space-y-2 border-t border-line-subtle pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 type-caption font-bold text-strong">
            <MapPinned
              className="h-3.5 w-3.5 text-accent-text"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Doprava a občanská vybavenost v okolí (do {valuation.poi.radiusM} m)</span>
          </div>
          <span className="rounded-pill bg-violet-50 px-2.5 py-0.5 type-caption font-bold text-violet-800 tnum">
            Skóre lokality {valuation.poi.locationScore}/100
            {loadingOsm
              ? " · načítám mapu…"
              : valuation.poi.source === "osm"
                ? " · OpenStreetMap"
                : ""}
          </span>
        </div>

        {visiblePois.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePois.map(({ cat, item, count }) => {
              if (!item) return null;
              const meta = POI_META[cat];
              const Icon = meta.icon;
              return (
                <div
                  key={cat}
                  className="flex items-start gap-2 rounded-md border border-line-subtle bg-subtle px-2.5 py-2"
                >
                  <span className="icon-well mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm">
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-1">
                      <p className="type-caption font-bold text-strong">{meta.label}</p>
                      <span className="shrink-0 type-caption font-bold text-accent-text tnum">
                        {item.distanceM} m
                      </span>
                    </div>
                    <p className="truncate type-caption text-muted">
                      {item.name}
                      {count > 1 ? ` (+${count - 1})` : ""} · ~{item.walkMinutes} min
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="type-caption text-muted">
            V okruhu {valuation.poi.radiusM} m nebyly na mapě nalezeny žádné záznamy MHD ani
            obchodů.
          </p>
        )}
      </div>
    </Card>
  );
}
