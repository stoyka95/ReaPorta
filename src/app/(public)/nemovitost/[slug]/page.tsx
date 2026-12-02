import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  Calculator,
  Calendar,
  Check,
  Compass,
  Layers,
  MapPin,
  Maximize2,
  Trees,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { BRAND } from "@/config/brand";
import { getListingBySlug, getSimilarListings } from "@/db/queries/listings";
import { valuateListingById } from "@/db/queries/valuation";
import { ListingGallery } from "@/components/listing/ListingGallery";
import { ContactCard } from "@/components/listing/ContactCard";
import { DetailActionButtons } from "@/components/listing/DetailActionButtons";
import { MortgageCalculator } from "@/components/listing/MortgageCalculator";
import { PriceValuationCard } from "@/components/listing/PriceValuationCard";
import { ReportListingDialog } from "@/components/listing/ReportListingDialog";
import { MobileContactBar } from "@/components/listing/MobileContactBar";
import { ListingCard } from "@/components/listing/ListingCard";
import { CompareButton } from "@/components/compare/CompareButton";
import { TrackListingView } from "@/components/history/TrackListingView";
import { RecentlyViewedSection } from "@/components/history/RecentlyViewedSection";
import { DynamicListingLocationMap } from "@/components/map/DynamicListingLocationMap";
import { Badge, PenbBadge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";
import { calculateMortgage } from "@/lib/mortgage";
import { cn } from "@/lib/cn";
import {
  AMENITY_LABELS,
  BUILDING_TYPE_LABELS,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  DISPOSITION_LABELS,
  formatArea,
  formatDate,
  formatFloor,
  formatPrice,
  formatPricePerM2,
  FURNISHED_LABELS,
  nbsp,
  OFFER_LABELS,
  OWNERSHIP_LABELS,
} from "@/lib/format";
import { CATEGORY_ENUM_TO_URL, OFFER_ENUM_TO_URL } from "@/lib/search/schema";

export const revalidate = 60;

const PUBLIC_VISIBLE_STATUSES = new Set(["active", "sold", "expired", "paused"]);

interface DetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: DetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);

  if (!listing || !PUBLIC_VISIBLE_STATUSES.has(listing.status)) {
    return { title: "Nabídka nenalezena" };
  }

  const priceText = formatPrice(listing.price, listing.priceUnit, {
    priceOnRequest: listing.priceOnRequest,
  });
  const description = `${listing.title} · ${priceText}. ${listing.description.slice(0, 140)}…`;

  return {
    title: `${listing.title} — ${priceText}`,
    description,
    alternates: {
      canonical: `/nemovitost/${listing.slug}`,
    },
    openGraph: {
      type: "website",
      locale: "cs_CZ",
      siteName: BRAND.name,
      title: `${listing.title} — ${priceText}`,
      description,
      url: `/nemovitost/${listing.slug}`,
    },
    robots:
      listing.status === "active" ? { index: true, follow: true } : { index: false, follow: true },
  };
}

import { getSessionUser } from "@/lib/auth/session";

export default async function ListingDetailPage({ params }: DetailPageProps) {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);

  if (!listing) {
    notFound();
  }

  if (!PUBLIC_VISIBLE_STATUSES.has(listing.status)) {
    const viewer = await getSessionUser();
    const canPreview =
      viewer !== null && (viewer.role === "admin" || viewer.id === listing.agentId);
    if (!canPreview) {
      notFound();
    }
  }

  const t = await getTranslations("detail");
  const [similarListings, initialValuation] = await Promise.all([
    getSimilarListings({
      excludeId: listing.id,
      offerType: listing.offerType,
      category: listing.category,
      city: listing.city,
      price: listing.price,
      limit: 4,
    }),
    valuateListingById(listing.id, { allowNetworkPoi: false }),
  ]);

  const isInactive = listing.status !== "active";
  const priceText = formatPrice(listing.price, listing.priceUnit, {
    priceOnRequest: listing.priceOnRequest,
  });
  const perM2Text =
    listing.offerType === "sale" && !listing.priceOnRequest
      ? formatPricePerM2(listing.pricePerM2)
      : null;

  const offerUrl = OFFER_ENUM_TO_URL[listing.offerType];
  const categoryUrl = CATEGORY_ENUM_TO_URL[listing.category];
  const locationDisplay = listing.district ?? listing.city;
  const addressLine =
    listing.showExactLocation && listing.street
      ? `${listing.street}${listing.houseNumber ? ` ${listing.houseNumber}` : ""}, ${locationDisplay}`
      : locationDisplay;

  const keyFacts: Array<{ icon: React.ReactNode; label: string; value: string }> = [];
  if (listing.disposition) {
    keyFacts.push({
      icon: <Building2 className="h-5 w-5 text-accent-text" strokeWidth={1.75} />,
      label: "Dispozice",
      value: DISPOSITION_LABELS[listing.disposition] ?? listing.disposition,
    });
  }
  if (listing.usableArea) {
    keyFacts.push({
      icon: <Maximize2 className="h-5 w-5 text-accent-text" strokeWidth={1.75} />,
      label: "Užitná plocha",
      value: formatArea(listing.usableArea) ?? "",
    });
  }
  if (listing.landArea && listing.category !== "flat") {
    keyFacts.push({
      icon: <Trees className="h-5 w-5 text-accent-text" strokeWidth={1.75} />,
      label: "Plocha pozemku",
      value: formatArea(listing.landArea) ?? "",
    });
  }
  const floorLabel = formatFloor(listing.floor, listing.floorsTotal);
  if (floorLabel) {
    keyFacts.push({
      icon: <Layers className="h-5 w-5 text-accent-text" strokeWidth={1.75} />,
      label: "Podlaží",
      value: floorLabel,
    });
  }
  if (listing.condition) {
    keyFacts.push({
      icon: <Compass className="h-5 w-5 text-accent-text" strokeWidth={1.75} />,
      label: "Stav",
      value: CONDITION_LABELS[listing.condition] ?? listing.condition,
    });
  }
  if (listing.yearBuilt) {
    keyFacts.push({
      icon: <Calendar className="h-5 w-5 text-accent-text" strokeWidth={1.75} />,
      label: "Rok výstavby",
      value: String(listing.yearBuilt),
    });
  }

  const basicSpecs: Array<{ label: string; value: string }> = [
    { label: "Typ nabídky", value: OFFER_LABELS[listing.offerType] ?? listing.offerType },
    { label: "Kategorie", value: CATEGORY_LABELS[listing.category] ?? listing.category },
  ];
  if (listing.subtype) basicSpecs.push({ label: "Podtyp", value: listing.subtype });
  if (listing.disposition) {
    basicSpecs.push({
      label: "Dispozice",
      value: DISPOSITION_LABELS[listing.disposition] ?? listing.disposition,
    });
  }
  if (listing.usableArea) {
    basicSpecs.push({ label: "Užitná plocha", value: formatArea(listing.usableArea) ?? "" });
  }
  if (listing.builtArea) {
    basicSpecs.push({ label: "Zastavěná plocha", value: formatArea(listing.builtArea) ?? "" });
  }
  if (listing.landArea) {
    basicSpecs.push({ label: "Plocha pozemku", value: formatArea(listing.landArea) ?? "" });
  }
  if (floorLabel) basicSpecs.push({ label: "Patro", value: floorLabel });
  if (listing.ownership) {
    basicSpecs.push({
      label: "Vlastnictví",
      value: OWNERSHIP_LABELS[listing.ownership] ?? listing.ownership,
    });
  }
  if (listing.furnished) {
    basicSpecs.push({
      label: "Vybavenost",
      value: FURNISHED_LABELS[listing.furnished] ?? listing.furnished,
    });
  }

  const buildingSpecs: Array<{ label: string; value: string }> = [];
  if (listing.condition) {
    buildingSpecs.push({
      label: "Stav objektu",
      value: CONDITION_LABELS[listing.condition] ?? listing.condition,
    });
  }
  if (listing.buildingType) {
    buildingSpecs.push({
      label: "Typ stavby",
      value: BUILDING_TYPE_LABELS[listing.buildingType] ?? listing.buildingType,
    });
  }
  if (listing.yearBuilt) {
    buildingSpecs.push({ label: "Rok výstavby", value: String(listing.yearBuilt) });
  }
  if (listing.lastRenovation) {
    buildingSpecs.push({ label: "Rok rekonstrukce", value: String(listing.lastRenovation) });
  }
  if (listing.availableFrom) {
    buildingSpecs.push({ label: "Volné od", value: formatDate(listing.availableFrom) });
  }
  if (listing.publishedAt) {
    buildingSpecs.push({ label: "Zveřejněno", value: formatDate(listing.publishedAt) });
  }

  const priceSlashIdx =
    !listing.priceOnRequest && listing.price !== null ? priceText.indexOf("/") : -1;
  const priceMainPart = priceSlashIdx > 0 ? priceText.slice(0, priceSlashIdx) : priceText;
  const priceUnitPart = priceSlashIdx > 0 ? priceText.slice(priceSlashIdx) : null;

  const estimatedMortgage =
    listing.offerType === "sale" && !listing.priceOnRequest && listing.price && listing.price > 0
      ? calculateMortgage({
          price: listing.price,
          downPaymentPercent: 20,
          annualInterestRate: 4.9,
          years: 30,
        }).monthlyPayment
      : null;

  const formatPercent = (ratio: number) => {
    const val = Number((ratio * 100).toFixed(1));
    return Number.isInteger(val) ? String(val) : val.toFixed(1).replace(".", ",");
  };

  const latestHistoryEntry = listing.priceHistory[0];
  const prevHistoryEntry = listing.priceHistory[1];
  const initialHistoryEntry = listing.priceHistory[listing.priceHistory.length - 1];

  const priceDrop =
    !listing.priceOnRequest &&
    latestHistoryEntry &&
    prevHistoryEntry &&
    prevHistoryEntry.price > 0 &&
    latestHistoryEntry.price < prevHistoryEntry.price
      ? {
          previousPrice: prevHistoryEntry.price,
          dropAmount: prevHistoryEntry.price - latestHistoryEntry.price,
          dropPercent: formatPercent(
            (prevHistoryEntry.price - latestHistoryEntry.price) / prevHistoryEntry.price,
          ),
        }
      : null;

  const totalPriceChange =
    !listing.priceOnRequest &&
    latestHistoryEntry &&
    initialHistoryEntry &&
    listing.priceHistory.length > 1 &&
    initialHistoryEntry.price > 0 &&
    latestHistoryEntry.price !== initialHistoryEntry.price
      ? {
          delta: latestHistoryEntry.price - initialHistoryEntry.price,
          percent: formatPercent(
            Math.abs(latestHistoryEntry.price - initialHistoryEntry.price) /
              initialHistoryEntry.price,
          ),
        }
      : null;

  const totalRentMonthly =
    listing.offerType === "rent" &&
    !listing.priceOnRequest &&
    listing.price !== null &&
    listing.feesMonthly !== null
      ? listing.price + listing.feesMonthly
      : null;

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listing.title,
    description: listing.description,
    url: `${appUrl}/nemovitost/${listing.slug}`,
    datePosted: listing.publishedAt?.toISOString(),
    address: {
      "@type": "PostalAddress",
      addressLocality: listing.city,
      addressRegion: listing.district ?? listing.city,
      addressCountry: "CZ",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: listing.lat,
      longitude: listing.lng,
    },
    ...(listing.price !== null
      ? {
          offers: {
            "@type": "Offer",
            price: listing.price,
            priceCurrency: "CZK",
            availability:
              listing.status === "active"
                ? "https://schema.org/InStock"
                : "https://schema.org/SoldOut",
          },
        }
      : {}),
  };

  const descriptionParagraphs = listing.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 pt-3.5 pb-20 sm:px-6 lg:space-y-5 lg:px-8 lg:pb-14">
      {/* JSON-LD strukturovaná data (AC-4.9) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c"),
        }}
      />

      {/* Uložení do klientské historie prohlížení */}
      {listing.status === "active" ? (
        <TrackListingView
          item={{
            id: listing.id,
            slug: listing.slug,
            title: listing.title,
            price: listing.price,
            priceUnit: listing.priceUnit,
            priceOnRequest: listing.priceOnRequest,
            offerType: listing.offerType,
            category: listing.category,
            city: listing.city,
            district: listing.district,
            usableArea: listing.usableArea,
            disposition: listing.disposition,
            coverKey: listing.images[0]?.storageKey ?? null,
            blurDataUrl: listing.images[0]?.blurDataUrl ?? null,
          }}
        />
      ) : null}

      {/* Drobečková navigace */}
      <Breadcrumbs
        items={[
          { label: "Úvod", href: "/" },
          { label: OFFER_LABELS[listing.offerType] ?? "Nabídky", href: `/${offerUrl}/vse` },
          {
            label: CATEGORY_LABELS[listing.category] ?? "Nemovitosti",
            href: `/${offerUrl}/${categoryUrl}`,
          },
          { label: locationDisplay },
        ]}
      />

      {/* Upozornění pro neaktivní nabídku (sold / expired / paused — AC-4.10, QA A17) */}
      {isInactive ? (
        <div
          role="alert"
          data-inactive-banner="true"
          className="flex items-start gap-3 rounded-lg border border-line bg-warning-bg p-3.5 text-warning"
        >
          <AlertTriangle
            className="mt-0.5 h-4.5 w-4.5 shrink-0"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="type-small font-bold">
              {listing.status === "sold" ? t("inactiveSold") : t("inactiveExpired")}
            </p>
            <p className="type-caption text-body">{t("inactiveNote")}</p>
          </div>
        </div>
      ) : null}

      {/* 1. Mozaiková galerie + Lightbox (AC-4.1) */}
      <ListingGallery
        title={listing.title}
        images={listing.images.map((img) => ({
          id: img.id,
          storageKey: img.storageKey,
          blurDataUrl: img.blurDataUrl,
          alt: img.alt,
        }))}
      />

      {/* 2. Dva sloupce: Bento obsah vlevo, sticky kontaktní karta vpravo */}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          {/* Bento hlavičková karta — jasné barevné a prostorové oddělení nadpisu, ceny a faktů */}
          <section className="bento-card space-y-4 rounded-lg p-4 sm:p-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
              {/* Levá část: štítky, nadpis h1, adresa a akce */}
              <div className="min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex h-6 items-center rounded-pill px-2.5 type-caption",
                      listing.offerType === "sale"
                        ? "bg-gray-900 text-gray-0"
                        : "border border-violet-200 bg-violet-100 text-violet-800",
                    )}
                  >
                    {OFFER_LABELS[listing.offerType]}
                  </span>
                  <Badge variant="neutral">{CATEGORY_LABELS[listing.category]}</Badge>
                  <PenbBadge energyClass={listing.energyClass} />
                  {priceDrop ? (
                    <Badge variant="reduced">Zlevněno −{priceDrop.dropPercent} %</Badge>
                  ) : null}
                  {listing.priceNegotiable ? <Badge variant="new">K jednání</Badge> : null}
                </div>

                <h1 className="type-h1 text-strong">{nbsp(listing.title)}</h1>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <p className="inline-flex items-center gap-1.5 type-small text-body">
                    <span className="icon-well inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-pill">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span>{addressLine}</span>
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <CompareButton
                      variant="pill"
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
                        condition: listing.condition,
                        energyClass: listing.energyClass,
                        amenities: listing.amenities,
                        coverKey: listing.images[0]?.storageKey ?? null,
                        blurDataUrl: listing.images[0]?.blurDataUrl ?? null,
                      }}
                    />
                    <DetailActionButtons
                      shareLabel={t("shareLink")}
                      linkCopiedText={t("linkCopied")}
                      printLabel={t("printSheet")}
                      title={listing.title}
                    />
                  </div>
                </div>
              </div>

              {/* Pravá část: izolovaný tónovaný Price Highlight Box */}
              <div className="price-highlight-box shrink-0 rounded-md px-4 py-3.5 lg:min-w-64 lg:text-right">
                <p className="type-eyebrow text-accent-text">
                  {listing.offerType === "sale" ? t("priceLabelSale") : t("priceLabelRent")}
                </p>
                <p className="mt-1 type-price-xl text-violet-900 tnum">
                  <span>{priceMainPart}</span>
                  {priceUnitPart ? (
                    <span className="ml-0.5 type-small font-normal text-muted">
                      {priceUnitPart}
                    </span>
                  ) : null}
                </p>

                {priceDrop ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 lg:justify-end">
                    <span className="type-caption text-muted tnum">
                      {t("priceOriginalLabel")}{" "}
                      <span className="line-through">
                        {formatPrice(priceDrop.previousPrice, listing.priceUnit)}
                      </span>
                    </span>
                    <a
                      href="#price-history"
                      className="press-scale inline-flex items-center gap-1 rounded-pill bg-success-bg px-2.5 py-0.5 type-caption font-bold text-success hover:underline tnum"
                    >
                      <TrendingDown className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>
                        {t("priceDropBadge", {
                          amount: formatPrice(priceDrop.dropAmount),
                          percent: priceDrop.dropPercent,
                        })}
                      </span>
                    </a>
                  </div>
                ) : null}

                {listing.offerType === "sale" && (perM2Text || estimatedMortgage) ? (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-violet-200/70 pt-2 lg:justify-end">
                    {perM2Text ? (
                      <span className="rounded-pill bg-violet-100 px-2.5 py-0.5 type-caption text-violet-800 tnum">
                        {perM2Text}
                      </span>
                    ) : null}
                    {estimatedMortgage ? (
                      <a
                        href="#mortgage-calc"
                        className="press-scale inline-flex items-center gap-1 rounded-pill border border-violet-200 bg-surface px-2.5 py-0.5 type-caption text-accent-text hover:bg-violet-100"
                      >
                        <Calculator className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                        <span className="tnum">
                          {t("estimatedMortgageLabel", { amount: formatPrice(estimatedMortgage) })}
                        </span>
                      </a>
                    ) : null}
                  </div>
                ) : null}

                {listing.offerType === "rent" && (listing.feesMonthly || listing.deposit) ? (
                  <div className="mt-2.5 space-y-1 border-t border-violet-200/70 pt-2 text-left type-caption lg:text-right">
                    {listing.feesMonthly ? (
                      <p className="text-body">
                        <span className="font-normal text-muted">{t("feesMonthly")}:</span>{" "}
                        <strong className="font-bold text-strong tnum">
                          +{formatPrice(listing.feesMonthly, "per_month")}
                        </strong>
                      </p>
                    ) : null}
                    {totalRentMonthly ? (
                      <p className="text-violet-800">
                        <span className="font-normal">{t("totalMonthlyLabel")}:</span>{" "}
                        <strong className="font-bold tnum">
                          {formatPrice(totalRentMonthly, "per_month")}
                        </strong>
                      </p>
                    ) : null}
                    {listing.deposit ? (
                      <p className="text-body">
                        <span className="font-normal text-muted">{t("deposit")}:</span>{" "}
                        <strong className="font-bold text-strong tnum">
                          {formatPrice(listing.deposit)}
                        </strong>
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            {/* 3. Jednořádkový 5sloupcový pás klíčových faktů (AC-4.2) */}
            {keyFacts.length > 0 ? (
              <div aria-labelledby="sec-facts" className="border-t border-line-subtle pt-3.5">
                <h2 id="sec-facts" className="sr-only">
                  {t("keyFacts")}
                </h2>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
                  {keyFacts.slice(0, 5).map((fact) => (
                    <div
                      key={fact.label}
                      className="flex items-start gap-2 rounded-md border border-line-subtle bg-subtle px-2.5 py-2.5 transition-colors duration-150 hover:border-violet-200 hover:bg-violet-50/60"
                    >
                      <span
                        className="icon-well mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm"
                        aria-hidden="true"
                      >
                        {fact.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="type-caption font-normal text-muted">{fact.label}</p>
                        <p className="mt-0.5 type-small font-bold leading-snug text-strong tnum">
                          {fact.value}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {/* 4. Popis nemovitosti */}
          <Card padding="md" className="space-y-2.5">
            <h2 className="section-accent-bar type-h3 text-strong">{t("description")}</h2>
            <div className="space-y-2.5">
              {descriptionParagraphs.map((para, idx) => (
                <p key={idx} className="max-w-[68ch] type-body text-body">
                  {nbsp(para)}
                </p>
              ))}
            </div>
          </Card>

          {/* 5. Rozčleněné Parametry ve 2 přehledných skupinách (Miller's Law) */}
          <Card padding="md" className="space-y-3.5">
            <h2 className="section-accent-bar type-h3 text-strong">{t("parameters")}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="overflow-hidden rounded-md border border-line-subtle">
                <div className="border-b border-violet-100 bg-violet-50/70 px-3.5 py-2 type-caption text-violet-800">
                  {t("specsGroupBasic")}
                </div>
                <dl className="divide-y divide-line-subtle">
                  {basicSpecs.map((pair) => (
                    <div
                      key={pair.label}
                      className="flex items-baseline justify-between gap-3 px-3.5 py-2 even:bg-subtle hover:bg-violet-50/40"
                    >
                      <dt className="type-small text-muted">{pair.label}</dt>
                      <dd className="type-small font-bold text-strong text-right tnum">
                        {pair.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="overflow-hidden rounded-md border border-line-subtle">
                <div className="border-b border-violet-100 bg-violet-50/70 px-3.5 py-2 type-caption text-violet-800">
                  {t("specsGroupBuilding")}
                </div>
                <dl className="divide-y divide-line-subtle">
                  {buildingSpecs.map((pair) => (
                    <div
                      key={pair.label}
                      className="flex items-baseline justify-between gap-3 px-3.5 py-2 even:bg-subtle hover:bg-violet-50/40"
                    >
                      <dt className="type-small text-muted">{pair.label}</dt>
                      <dd className="type-small font-bold text-strong text-right tnum">
                        {pair.value}
                      </dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2 even:bg-subtle hover:bg-violet-50/40">
                    <dt className="type-small text-muted">Energetická třída</dt>
                    <dd>
                      <PenbBadge energyClass={listing.energyClass} />
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </Card>

          {/* 6. Vybavení */}
          {listing.amenities.length > 0 ? (
            <Card padding="md" className="space-y-3">
              <h2 className="section-accent-bar type-h3 text-strong">{t("amenities")}</h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {listing.amenities.map((a) => (
                  <li
                    key={a}
                    className="flex items-center gap-2 rounded-md border border-violet-100 bg-violet-50/50 px-3 py-2 type-small font-bold text-strong"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-pill bg-violet-100 text-accent-text">
                      <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <span>{AMENITY_LABELS[a] ?? a}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {/* Historie ceny (pokud existuje) */}
          {listing.priceHistory.length > 1 ? (
            <Card id="price-history" padding="md" className="scroll-mt-24 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="section-accent-bar type-h3 text-strong">{t("priceHistory")}</h2>
                {totalPriceChange ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 type-caption font-bold tnum",
                      totalPriceChange.delta < 0
                        ? "bg-success-bg text-success"
                        : "bg-warning-bg text-warning",
                    )}
                  >
                    {totalPriceChange.delta < 0 ? (
                      <TrendingDown className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <TrendingUp className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>
                      {t("priceHistoryTotalChange")}: {totalPriceChange.delta < 0 ? "−" : "+"}
                      {formatPrice(Math.abs(totalPriceChange.delta))} (
                      {totalPriceChange.delta < 0 ? "−" : "+"}
                      {totalPriceChange.percent} %)
                    </span>
                  </span>
                ) : null}
              </div>

              <ul className="divide-y divide-line-subtle overflow-hidden rounded-md border border-line-subtle">
                {listing.priceHistory.map((entry, idx) => {
                  const older = listing.priceHistory[idx + 1];
                  const delta = older ? entry.price - older.price : null;
                  const deltaPercent =
                    older && older.price > 0 && delta !== null
                      ? formatPercent(Math.abs(delta) / older.price)
                      : null;

                  return (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 type-small even:bg-subtle"
                    >
                      <span className="text-muted tnum">{formatDate(entry.changedAt)}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {delta === null ? (
                          <span className="rounded-pill bg-subtle px-2 py-0.5 type-caption text-muted">
                            {t("priceHistoryInitial")}
                          </span>
                        ) : delta < 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-success-bg px-2 py-0.5 type-caption font-bold text-success tnum">
                            <TrendingDown className="h-3 w-3" strokeWidth={2} aria-hidden="true" />−
                            {formatPrice(Math.abs(delta))} (−{deltaPercent} %)
                          </span>
                        ) : delta > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-warning-bg px-2 py-0.5 type-caption font-bold text-warning tnum">
                            <TrendingUp className="h-3 w-3" strokeWidth={2} aria-hidden="true" />+
                            {formatPrice(delta)} (+{deltaPercent} %)
                          </span>
                        ) : null}
                        <span className="font-bold text-strong tnum">
                          {formatPrice(entry.price, listing.priceUnit)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ) : null}

          {/* 6b. Odhad tržní ceny & vybavenost v okolí (automaticky z mapy) */}
          {initialValuation ? (
            <PriceValuationCard
              listingId={listing.id}
              priceUnit={listing.priceUnit}
              initialValuation={initialValuation}
            />
          ) : null}

          {/* 7. Mapa polohy (přesný bod nebo ~300m kruh dle AC-3.4 / QA A19) */}
          <Card padding="md" className="space-y-3">
            <h2 className="section-accent-bar type-h3 text-strong">{t("location")}</h2>
            {!listing.showExactLocation ? (
              <p className="rounded-md border border-violet-200 bg-violet-50 px-3.5 py-2 type-small text-violet-800">
                {t("approxLocationBanner")}
              </p>
            ) : null}
            <DynamicListingLocationMap
              lat={listing.lat}
              lng={listing.lng}
              showExactLocation={listing.showExactLocation}
              label={locationDisplay}
            />
          </Card>

          {/* 8. Hypoteční kalkulačka (u prodeje — AC-4.6, QA A16) */}
          {listing.offerType === "sale" ? (
            <MortgageCalculator initialPrice={listing.price ?? 5_000_000} />
          ) : null}

          {/* Nahlásit inzerát (AC-4.8) */}
          <div className="flex items-center justify-between rounded-xl border border-line-subtle bg-surface px-4 py-2.5">
            <span className="type-small text-muted">
              Všimli jste si nepřesnosti v popisu nebo ceně?
            </span>
            <ReportListingDialog listingId={listing.id} />
          </div>
        </div>

        {/* Sticky kontaktní karta na desktopu */}
        <aside className="lg:sticky lg:top-18">
          <ContactCard
            listingId={listing.id}
            listingTitle={listing.title}
            agent={listing.agent}
            agency={listing.agency}
            disabled={isInactive}
          />
        </aside>
      </div>

      {/* 9. Podobné nabídky (AC-4.7) */}
      {similarListings.length > 0 ? (
        <section aria-labelledby="sec-similar" className="space-y-3.5 pt-3">
          <h2 id="sec-similar" className="type-h2 text-strong">
            {t("similarTitle")}
          </h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {similarListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      ) : null}

      {/* 10. Naposledy prohlížené nabídky (mimo aktuální) */}
      <RecentlyViewedSection excludeListingId={listing.id} maxItems={4} />

      {/* Mobilní lepicí spodní lišta (DESIGN.md kap. 7) */}
      <MobileContactBar priceText={priceText} />
    </div>
  );
}
