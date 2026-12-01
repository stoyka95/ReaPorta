"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, ImageOff, MapPin, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useViewedListings, type ViewedListingItem } from "@/lib/browsing-history";
import { DISPOSITION_LABELS, formatArea, formatListingCount, formatPrice } from "@/lib/format";
import { getImageVariantUrl } from "@/lib/media-url";

function useRelativeViewedLabel() {
  const t = useTranslations("history");

  return React.useCallback(
    (viewedAt: number): string => {
      const diffMs = Math.max(0, Date.now() - viewedAt);
      const diffMinutes = Math.floor(diffMs / 60_000);
      if (diffMinutes < 1) return t("viewedJustNow");
      if (diffMinutes < 60) return t("viewedMinutesAgo", { count: diffMinutes });
      const diffHours = Math.floor(diffMinutes / 60);
      if (diffHours < 24) return t("viewedHoursAgo", { count: diffHours });
      const diffDays = Math.floor(diffHours / 24);
      return t("viewedDaysAgo", { count: diffDays });
    },
    [t],
  );
}

interface HistoryListingCardProps {
  item: ViewedListingItem;
  viewedLabel: string;
  removeLabel: string;
  noPhotoLabel: string;
  onRemove: (id: string) => void;
}

function HistoryListingCard({
  item,
  viewedLabel,
  removeLabel,
  noPhotoLabel,
  onRemove,
}: HistoryListingCardProps) {
  const priceText = formatPrice(item.price, item.priceUnit, {
    priceOnRequest: item.priceOnRequest,
  });
  const areaText = formatArea(item.usableArea);
  const dispositionText = item.disposition
    ? (DISPOSITION_LABELS[item.disposition] ?? item.disposition)
    : null;
  const locationLabel = item.district ?? item.city;
  const metaParts = [dispositionText, areaText].filter(Boolean);

  return (
    <article className="group relative flex h-full min-w-0 flex-col rounded-xl border border-line-subtle bg-surface p-2 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-line hover:shadow-float">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-gray-100">
        <Link
          href={`/nemovitost/${item.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full"
        >
          {item.coverKey ? (
            <Image
              src={getImageVariantUrl(item.coverKey, "card")}
              alt={item.title}
              fill
              placeholder={item.blurDataUrl ? "blur" : "empty"}
              blurDataURL={item.blurDataUrl ?? undefined}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 310px"
              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
              <ImageOff className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
              <span className="type-caption">{noPhotoLabel}</span>
            </div>
          )}
        </Link>

        <span className="glass-3 pointer-events-none absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 type-caption text-strong">
          <Clock
            className="h-3 w-3 shrink-0 text-accent-text"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{viewedLabel}</span>
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove(item.id);
          }}
          aria-label={removeLabel}
          title={removeLabel}
          className="glass-3 absolute top-2.5 right-2.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-pill text-body transition-colors duration-150 hover:bg-surface hover:text-strong cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-2.5 pt-3">
        <div>
          <p className="type-price text-strong tnum">{priceText}</p>
          <h2 className="mt-1.5 line-clamp-2 type-body font-medium text-strong">
            <Link
              href={`/nemovitost/${item.slug}`}
              className="after:absolute after:inset-0 after:z-0 focus-visible:outline-none"
            >
              {item.title}
            </Link>
          </h2>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 type-small text-muted">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">{locationLabel}</span>
          </span>
          {metaParts.length > 0 ? (
            <span className="shrink-0 type-caption text-body tnum">{metaParts.join(" · ")}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function HistoryPageClient() {
  const t = useTranslations("history");
  const tCard = useTranslations("card");
  const { items, removeItem, clearAll, hydrated } = useViewedListings();
  const formatViewedAt = useRelativeViewedLabel();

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
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className={
                  idx === 0
                    ? "rounded-xl border border-line-subtle bg-surface p-2 shadow-card"
                    : idx === 1
                      ? "hidden rounded-xl border border-line-subtle bg-surface p-2 shadow-card sm:block"
                      : "hidden rounded-xl border border-line-subtle bg-surface p-2 shadow-card lg:block"
                }
              >
                <Skeleton rounded="lg" className="aspect-[16/10] w-full" />
                <div className="space-y-2 p-2.5 pt-3">
                  <Skeleton rounded="sm" className="h-5 w-1/2" />
                  <Skeleton rounded="sm" className="h-4 w-full" />
                  <Skeleton rounded="sm" className="h-3.5 w-2/3" />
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <HistoryListingCard
                key={item.id}
                item={item}
                viewedLabel={formatViewedAt(item.viewedAt)}
                removeLabel={t("removeOne")}
                noPhotoLabel={tCard("noPhoto")}
                onRemove={removeItem}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
