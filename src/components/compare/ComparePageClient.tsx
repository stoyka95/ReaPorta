"use client";

import Image from "next/image";
import Link from "next/link";
import { Award, Check, ImageOff, MapPin, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { PenbBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCompareListings } from "@/lib/compare-store";
import {
  AMENITY_LABELS,
  CONDITION_LABELS,
  DISPOSITION_LABELS,
  OFFER_LABELS,
  formatArea,
  formatListingCount,
  formatPrice,
  formatPricePerM2,
} from "@/lib/format";
import { getImageVariantUrl } from "@/lib/media-url";
import { cn } from "@/lib/cn";

export function ComparePageClient() {
  const t = useTranslations("compare");
  const tCard = useTranslations("card");
  const { items, hydrated, removeItem, clearAll } = useCompareListings();

  const pricedItems = items.filter((i) => !i.priceOnRequest && i.price !== null && i.price > 0);
  const minPrice =
    pricedItems.length >= 2 ? Math.min(...pricedItems.map((i) => i.price as number)) : null;

  const perM2Items = items.filter((i) => i.pricePerM2 !== null && i.pricePerM2 > 0);
  const minPerM2 =
    perM2Items.length >= 2 ? Math.min(...perM2Items.map((i) => i.pricePerM2 as number)) : null;

  const areaItems = items.filter((i) => i.usableArea !== null && i.usableArea > 0);
  const maxArea =
    areaItems.length >= 2 ? Math.max(...areaItems.map((i) => i.usableArea as number)) : null;

  const allAmenities = Array.from(new Set(items.flatMap((i) => i.amenities)));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="type-eyebrow text-accent-text">{t("eyebrow")}</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="type-h1 text-strong">{t("pageTitle")}</h1>
            {hydrated && items.length > 0 ? (
              <span className="inline-flex h-6 items-center rounded-pill bg-violet-100 px-2.5 type-caption text-violet-800 tnum">
                {formatListingCount(items.length)}
              </span>
            ) : null}
          </div>
          <p className="max-w-2xl type-body text-muted">{t("pageSubtitle")}</p>
        </div>

        {hydrated && items.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAll}
            leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.75} />}
          >
            {t("clearAll")}
          </Button>
        ) : null}
      </header>

      <div className="min-h-72">
        {!hydrated ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className="bento-card rounded-xl p-3">
                <Skeleton rounded="lg" className="aspect-[16/10] w-full" />
                <div className="space-y-2 pt-3">
                  <Skeleton rounded="sm" className="h-5 w-1/2" />
                  <Skeleton rounded="sm" className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyDesc")}
            action={
              <Button variant="primary" asChild>
                <Link href="/prodej/byty">{t("browseAction")}</Link>
              </Button>
            }
          />
        ) : (
          <div className="bento-card overflow-x-auto rounded-lg">
            <table className="w-full min-w-[640px] table-fixed border-collapse text-left">
              <thead>
                <tr className="border-b border-line-subtle bg-subtle/70">
                  <th className="w-44 p-4 align-top type-caption text-muted">Nemovitost</th>
                  {items.map((item) => (
                    <th key={item.id} className="p-4 align-top">
                      <div className="space-y-2.5">
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-gray-100">
                          {item.coverKey ? (
                            <Image
                              src={getImageVariantUrl(item.coverKey, "card")}
                              alt={item.title}
                              fill
                              placeholder={item.blurDataUrl ? "blur" : "empty"}
                              blurDataURL={item.blurDataUrl ?? undefined}
                              sizes="260px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted">
                              <ImageOff className="h-6 w-6" aria-hidden="true" />
                              <span className="type-caption">{tCard("noPhoto")}</span>
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`${t("remove")}: ${item.title}`}
                            className="glass-3 press-scale absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-pill text-body hover:text-strong cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>

                        <Link
                          href={`/nemovitost/${item.slug}`}
                          className="line-clamp-2 block type-small font-bold text-strong hover:text-accent-text"
                        >
                          {item.title}
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle type-small">
                {/* Cena */}
                <tr className="bg-violet-50/40">
                  <th className="p-3.5 font-bold text-strong">{t("rowPrice")}</th>
                  {items.map((item) => {
                    const isBest =
                      minPrice !== null && !item.priceOnRequest && item.price === minPrice;
                    return (
                      <td key={item.id} className="p-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="type-price text-strong tnum">
                            {formatPrice(item.price, item.priceUnit, {
                              priceOnRequest: item.priceOnRequest,
                            })}
                          </span>
                          {isBest ? (
                            <span className="inline-flex items-center gap-1 rounded-pill bg-success-bg px-2 py-0.5 type-caption text-success">
                              <Award className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                              {t("bestPrice")}
                            </span>
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Cena za m² */}
                <tr>
                  <th className="p-3.5 font-medium text-muted">{t("rowPerM2")}</th>
                  {items.map((item) => {
                    const isBest = minPerM2 !== null && item.pricePerM2 === minPerM2;
                    return (
                      <td key={item.id} className="p-3.5 tnum">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-strong">
                            {item.pricePerM2 ? formatPricePerM2(item.pricePerM2) : "—"}
                          </span>
                          {isBest ? (
                            <span className="inline-flex items-center gap-1 rounded-pill bg-success-bg px-2 py-0.5 type-caption text-success">
                              <Award className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                              {t("bestPerM2")}
                            </span>
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Užitná plocha */}
                <tr className="bg-subtle/60">
                  <th className="p-3.5 font-medium text-muted">{t("rowArea")}</th>
                  {items.map((item) => {
                    const isBest = maxArea !== null && item.usableArea === maxArea;
                    return (
                      <td key={item.id} className="p-3.5 tnum">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-strong">
                            {item.usableArea ? formatArea(item.usableArea) : "—"}
                          </span>
                          {isBest ? (
                            <span className="inline-flex items-center gap-1 rounded-pill bg-violet-100 px-2 py-0.5 type-caption text-violet-800">
                              {t("bestArea")}
                            </span>
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Typ nabídky */}
                <tr>
                  <th className="p-3.5 font-medium text-muted">{t("rowOffer")}</th>
                  {items.map((item) => (
                    <td key={item.id} className="p-3.5">
                      <span
                        className={cn(
                          "inline-flex h-6 items-center rounded-pill px-2.5 type-caption",
                          item.offerType === "sale"
                            ? "bg-gray-900 text-gray-0"
                            : "border border-violet-200 bg-violet-100 text-violet-800",
                        )}
                      >
                        {OFFER_LABELS[item.offerType] ?? item.offerType}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Dispozice */}
                <tr className="bg-subtle/60">
                  <th className="p-3.5 font-medium text-muted">{t("rowDisposition")}</th>
                  {items.map((item) => (
                    <td key={item.id} className="p-3.5 font-bold text-strong">
                      {item.disposition
                        ? (DISPOSITION_LABELS[item.disposition] ?? item.disposition)
                        : "—"}
                    </td>
                  ))}
                </tr>

                {/* Lokalita */}
                <tr>
                  <th className="p-3.5 font-medium text-muted">{t("rowLocation")}</th>
                  {items.map((item) => (
                    <td key={item.id} className="p-3.5 text-body">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-accent-text"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{item.district ?? item.city}</span>
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Stav */}
                <tr className="bg-subtle/60">
                  <th className="p-3.5 font-medium text-muted">{t("rowCondition")}</th>
                  {items.map((item) => (
                    <td key={item.id} className="p-3.5 text-body">
                      {item.condition ? (CONDITION_LABELS[item.condition] ?? item.condition) : "—"}
                    </td>
                  ))}
                </tr>

                {/* PENB */}
                <tr>
                  <th className="p-3.5 font-medium text-muted">{t("rowPenb")}</th>
                  {items.map((item) => (
                    <td key={item.id} className="p-3.5">
                      <PenbBadge energyClass={item.energyClass} />
                    </td>
                  ))}
                </tr>

                {/* Vybavení */}
                {allAmenities.length > 0 ? (
                  <tr className="bg-subtle/60">
                    <th className="p-3.5 align-top font-medium text-muted">{t("rowAmenities")}</th>
                    {items.map((item) => (
                      <td key={item.id} className="p-3.5 align-top">
                        {item.amenities.length > 0 ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {item.amenities.map((a) => (
                              <li
                                key={a}
                                className="inline-flex items-center gap-1 rounded-pill border border-violet-100 bg-violet-50 px-2 py-0.5 type-caption text-violet-800"
                              >
                                <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                                <span>{AMENITY_LABELS[a] ?? a}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ) : null}

                {/* Akce */}
                <tr>
                  <th className="p-3.5" />
                  {items.map((item) => (
                    <td key={item.id} className="p-3.5">
                      <Button variant="secondary" size="sm" className="w-full" asChild>
                        <Link href={`/nemovitost/${item.slug}`}>{t("openDetail")}</Link>
                      </Button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
