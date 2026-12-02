"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Heart, MapPin, ImageOff } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ListingCardItem } from "@/db/queries/listings";
import { Badge } from "@/components/ui/Badge";
import { CompareButton } from "@/components/compare/CompareButton";
import { AMENITY_LABELS, formatPrice, formatPricePerM2 } from "@/lib/format";
import { getImageVariantUrl } from "@/lib/media-url";
import { useSession } from "@/components/auth/SessionProvider";
import { cn } from "@/lib/cn";

export interface ListingCardProps {
  listing: ListingCardItem;
  variant?: "vertical" | "horizontal";
  priority?: boolean;
  highlighted?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFavoriteClick?: (listingId: string) => void;
}

export function ListingCard({
  listing,
  variant = "vertical",
  priority = false,
  highlighted = false,
  onMouseEnter,
  onMouseLeave,
  onFavoriteClick,
}: ListingCardProps) {
  const t = useTranslations("card");
  const { isFavorite, toggleFavorite } = useSession();
  const [photoIdx, setPhotoIdx] = React.useState(0);
  const [popKey, setPopKey] = React.useState(0);
  const favorited = isFavorite(listing.id);

  const photos = listing.images;
  const maxPhotos = Math.min(5, photos.length);
  const activePhoto = photos[photoIdx] ?? photos[0];
  const priceText = formatPrice(listing.price, listing.priceUnit, {
    priceOnRequest: listing.priceOnRequest,
  });
  const slashIndex =
    !listing.priceOnRequest && listing.price !== null ? priceText.indexOf("/") : -1;
  const priceAmount = slashIndex > 0 ? priceText.slice(0, slashIndex) : priceText;
  const priceSuffix = slashIndex > 0 ? priceText.slice(slashIndex) : null;
  const perM2Text =
    listing.offerType === "sale" && !listing.priceOnRequest
      ? formatPricePerM2(listing.pricePerM2)
      : null;

  const locationLabel = listing.district ?? listing.city;
  const visibleAmenities = listing.amenities.slice(0, 3);
  const overflowCount = Math.max(0, listing.amenities.length - 3);
  const isHorizontal = variant === "horizontal";

  function handleHeart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setPopKey((k) => k + 1);
    void toggleFavorite(listing.id);
    onFavoriteClick?.(listing.id);
  }

  function stepPhoto(e: React.MouseEvent, delta: number) {
    e.preventDefault();
    e.stopPropagation();
    if (maxPhotos <= 1) return;
    setPhotoIdx((prev) => (prev + delta + maxPhotos) % maxPhotos);
  }

  return (
    <article
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={cn(
        "card-interactive group relative min-w-0 rounded-lg border bg-surface p-2 shadow-card",
        highlighted ? "border-accent ring-2 ring-violet-300" : "border-line-subtle",
        isHorizontal ? "grid grid-cols-1 gap-3 sm:grid-cols-[40%_1fr]" : "flex h-full flex-col",
      )}
    >
      {/* Obrázková část (16:10) */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-gray-100">
        <Link
          href={`/nemovitost/${listing.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full"
        >
          {activePhoto ? (
            <Image
              src={getImageVariantUrl(activePhoto.storageKey, "card")}
              alt={activePhoto.alt}
              fill
              priority={priority}
              placeholder="blur"
              blurDataURL={activePhoto.blurDataUrl}
              sizes={
                isHorizontal
                  ? "(max-width: 640px) 100vw, 260px"
                  : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 310px"
              }
              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
              <ImageOff className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
              <span className="type-caption">{t("noPhoto")}</span>
            </div>
          )}
        </Link>

        {/* Horní štítky */}
        <div className="pointer-events-none absolute top-2 left-2 z-10 flex flex-wrap items-center gap-1">
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-pill px-2.5 type-caption whitespace-nowrap shadow-card",
              listing.offerType === "sale"
                ? "bg-gray-900 text-gray-0"
                : "border border-violet-200 bg-violet-100 text-violet-800",
            )}
          >
            {listing.offerType === "sale" ? t("offerSale") : t("offerRent")}
          </span>
          {listing.isNew ? <Badge variant="new">{t("badgeNew")}</Badge> : null}
          {listing.isReduced ? (
            <Badge variant="reduced">
              {listing.priceDropPercent
                ? t("badgeReducedPercent", { percent: listing.priceDropPercent })
                : t("badgeReduced")}
            </Badge>
          ) : null}
        </div>

        {/* Porovnání + Srdce oblíbených */}
        <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5">
          <CompareButton
            item={{
              id: listing.id,
              slug: listing.slug,
              title: listing.title,
              price: listing.price,
              priceUnit: listing.priceUnit,
              priceOnRequest: listing.priceOnRequest,
              pricePerM2: listing.pricePerM2,
              offerType: listing.offerType,
              category: listing.category,
              city: listing.city,
              district: listing.district,
              usableArea: listing.usableArea,
              disposition: listing.disposition,
              condition: null,
              energyClass: listing.energyClass,
              amenities: listing.amenities,
              coverKey: photos[0]?.storageKey ?? null,
              blurDataUrl: photos[0]?.blurDataUrl ?? null,
            }}
          />
          <button
            type="button"
            onClick={handleHeart}
            aria-pressed={favorited}
            aria-label={favorited ? t("favoriteRemove") : t("favoriteAdd")}
            className={cn(
              "glass-3 press-scale inline-flex h-8.5 w-8.5 items-center justify-center rounded-pill hover:scale-105 cursor-pointer",
              favorited ? "text-accent" : "text-strong",
            )}
          >
            <Heart
              key={popKey}
              className={cn("h-4 w-4", favorited && "fill-current", popKey > 0 && "heart-pop")}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Rychlé šipky fotogalerie při hoveru (vzor Airbnb / UlovDomov) */}
        {maxPhotos > 1 ? (
          <>
            <button
              type="button"
              aria-label={t("prevPhoto")}
              onClick={(e) => stepPhoto(e, -1)}
              className="glass-3 press-scale absolute top-1/2 left-2 z-20 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-pill text-strong opacity-0 transition-opacity duration-150 group-hover:opacity-100 md:inline-flex cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t("nextPhoto")}
              onClick={(e) => stepPhoto(e, 1)}
              className="glass-3 press-scale absolute top-1/2 right-2 z-20 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-pill text-strong opacity-0 transition-opacity duration-150 group-hover:opacity-100 md:inline-flex cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
            <div className="absolute right-0 bottom-2 left-0 z-20 hidden items-center justify-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 md:flex">
              {photos.slice(0, 5).map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  aria-label={`Fotka ${idx + 1} z ${maxPhotos}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setPhotoIdx(idx);
                  }}
                  className={cn(
                    "press-scale h-2 w-2 rounded-pill transition-transform duration-150 cursor-pointer",
                    idx === photoIdx
                      ? "scale-125 bg-gray-0 shadow-card"
                      : "bg-gray-0/65 hover:bg-gray-0",
                  )}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* Textová část */}
      <div className="flex flex-1 flex-col justify-between p-2.5 pt-2">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <p className="type-price text-strong tnum">
              <span>{priceAmount}</span>
              {priceSuffix ? (
                <span className="ml-0.5 type-caption font-medium text-muted">{priceSuffix}</span>
              ) : null}
            </p>
            {perM2Text ? (
              <p className="rounded-pill bg-violet-50 px-2 py-0.5 type-caption text-violet-800 tnum">
                {perM2Text}
              </p>
            ) : listing.priceNegotiable && !listing.priceOnRequest ? (
              <span className="type-caption text-muted">{t("priceNegotiable")}</span>
            ) : null}
          </div>

          {listing.isReduced &&
          listing.previousPrice &&
          listing.priceDropAmount &&
          !listing.priceOnRequest ? (
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 type-caption tnum">
              <span className="text-muted line-through">
                {formatPrice(listing.previousPrice, listing.priceUnit)}
              </span>
              <span className="rounded-pill bg-success-bg px-1.5 py-0.5 font-bold text-success">
                −{formatPrice(listing.priceDropAmount)}
              </span>
            </div>
          ) : null}

          <h3 className="mt-1 line-clamp-2 type-small font-semibold leading-snug text-strong">
            <Link
              href={`/nemovitost/${listing.slug}`}
              className="after:absolute after:inset-0 after:z-0 focus-visible:outline-none"
            >
              {listing.title}
            </Link>
          </h3>

          <p className="mt-1 flex items-center gap-1 type-caption text-muted">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-accent-text"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="truncate">{locationLabel}</span>
          </p>
        </div>

        <div
          className="mt-2 flex h-5.5 flex-nowrap items-center gap-1 overflow-hidden"
          aria-hidden={visibleAmenities.length === 0 ? true : undefined}
        >
          {visibleAmenities.map((amenity) => (
            <span
              key={amenity}
              className="inline-flex h-5.5 shrink-0 items-center whitespace-nowrap rounded-pill border border-line-subtle bg-subtle px-2 type-caption text-body"
            >
              {AMENITY_LABELS[amenity] ?? amenity}
            </span>
          ))}
          {overflowCount > 0 ? (
            <span className="inline-flex h-5.5 shrink-0 items-center whitespace-nowrap rounded-pill border border-line-subtle bg-subtle px-2 type-caption text-muted tnum">
              +{overflowCount}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
