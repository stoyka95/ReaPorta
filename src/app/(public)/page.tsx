import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, Car, Home, Store, Trees } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { HeroSearchPanel } from "@/components/home/HeroSearchPanel";
import { TrustStatsStrip } from "@/components/home/TrustStatsStrip";
import { RecentlyViewedSection } from "@/components/history/RecentlyViewedSection";
import { ListingCard } from "@/components/listing/ListingCard";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { BRAND } from "@/config/brand";
import { getFeaturedAndNewListings, getPortalStats } from "@/db/queries/listings";
import { getPopularCities } from "@/db/queries/locations";
import { formatListingCount, nbsp } from "@/lib/format";

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const CITY_BACKDROPS = [
  "/media/pool/exterior-01-card.webp",
  "/media/pool/exterior-03-card.webp",
  "/media/pool/house-02-card.webp",
  "/media/pool/exterior-04-card.webp",
  "/media/pool/house-01-card.webp",
  "/media/pool/exterior-05-card.webp",
  "/media/pool/house-03-card.webp",
  "/media/pool/exterior-02-card.webp",
];

export default async function HomePage() {
  const t = await getTranslations("home");
  const [{ newest, featured }, popularCities, stats] = await Promise.all([
    getFeaturedAndNewListings(),
    getPopularCities(),
    getPortalStats(),
  ]);

  const categories = [
    { key: "flat", href: "/prodej/byty", icon: Building2 },
    { key: "house", href: "/prodej/domy", icon: Home },
    { key: "land", href: "/prodej/pozemky", icon: Trees },
    { key: "commercial", href: "/prodej/komercni", icon: Store },
    { key: "other", href: "/prodej/ostatni", icon: Car },
  ] as const;

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: BRAND.name,
        url: baseUrl,
        logo: `${baseUrl}/brand/icon-512.png`,
        email: BRAND.email,
      },
      {
        "@type": "WebSite",
        name: BRAND.name,
        url: baseUrl,
        potentialAction: {
          "@type": "SearchAction",
          target: `${baseUrl}/prodej/vse?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl space-y-9 px-4 pt-5 pb-8 sm:px-6 lg:space-y-12 lg:px-8 lg:pt-7">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* 1. Kompaktní Hero sekce */}
      <section className="grid items-center gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:gap-8">
        <div className="space-y-4">
          <div className="space-y-2.5">
            <p className="type-eyebrow text-accent-text">{t("eyebrow")}</p>
            <h1 className="type-display text-strong max-w-2xl">{nbsp(t("heroTitle"))}</h1>
            <p className="type-body-lg max-w-xl text-body">{nbsp(t("heroSubtitle"))}</p>
          </div>
          <HeroSearchPanel />
        </div>

        {/* Architektonický okenní výřez na desktopu */}
        <div className="relative hidden aspect-[5/4] overflow-hidden rounded-2xl border border-line-subtle bg-surface shadow-float lg:block">
          <Image
            src="/media/pool/living-01-full.webp"
            alt="Světlý interiér moderního bytu"
            fill
            priority
            sizes="(max-width: 1280px) 36vw, 420px"
            className="object-cover"
          />
          <div className="scrim-photo absolute inset-0" aria-hidden="true" />
          <div className="absolute right-4 bottom-4 left-4">
            <GlassPanel
              level={2}
              padding="sm"
              radius="xl"
              className="flex items-center justify-between gap-3"
            >
              <div>
                <p className="type-caption text-muted">{t("heroHighlightLabel")}</p>
                <p className="type-h3 text-strong tnum">
                  {formatListingCount(stats.activeListings)}
                </p>
              </div>
              <Button variant="secondary" size="sm" asChild>
                <Link href="/prodej/vse">
                  <span>{t("viewAll")}</span>
                </Link>
              </Button>
            </GlassPanel>
          </div>
        </div>
      </section>

      {/* 2. Rychlé kompaktní dlaždice kategorií (AC-1.2) */}
      <section aria-labelledby="sec-categories" className="space-y-3.5">
        <div className="space-y-0.5">
          <p className="type-eyebrow text-muted">{t("categoriesEyebrow")}</p>
          <h2 id="sec-categories" className="type-h2 text-strong">
            {t("categoriesTitle")}
          </h2>
        </div>

        <div className="reaporta-stagger grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-3">
          {categories.map(({ key, href, icon: Icon }) => (
            <Link
              key={key}
              href={href}
              className="bento-card card-interactive group flex items-center justify-between gap-2 rounded-xl p-3 sm:gap-2.5 sm:p-3.5"
            >
              <span className="icon-well inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 group-hover:border-accent group-hover:bg-accent group-hover:text-on-accent">
                <Icon className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate type-h4 text-strong">{t(`categories.${key}`)}</p>
                <p className="truncate type-caption text-muted font-normal">
                  {t(`categories.${key}Desc`)}
                </p>
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-muted transition-[transform,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* 2b. Naposledy prohlížené nabídky (klientská historie) */}
      <RecentlyViewedSection maxItems={4} />

      {/* 3. Nové nabídky (AC-1.3) */}
      <section aria-labelledby="sec-newest" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <p className="type-eyebrow text-muted">{t("newestEyebrow")}</p>
            <h2 id="sec-newest" className="section-accent-bar type-h2 text-strong">
              {t("newestTitle")}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="press-scale"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            asChild
          >
            <Link href="/prodej/vse">{t("viewAll")}</Link>
          </Button>
        </div>

        <div className="reaporta-stagger grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {newest.map((listing, idx) => (
            <ListingCard key={listing.id} listing={listing} priority={idx < 2} />
          ))}
        </div>
      </section>

      {/* 4. Doporučené nabídky (AC-1.3) */}
      <section aria-labelledby="sec-featured" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <p className="type-eyebrow text-muted">{t("featuredEyebrow")}</p>
            <h2 id="sec-featured" className="section-accent-bar type-h2 text-strong">
              {t("featuredTitle")}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="press-scale"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            asChild
          >
            <Link href="/pronajem/vse">{t("viewAll")}</Link>
          </Button>
        </div>

        <div className="reaporta-stagger grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {/* 5. Oblíbené lokality — 8 měst s počty z DB (AC-1.4) */}
      <section aria-labelledby="sec-cities" className="space-y-4">
        <div className="space-y-0.5">
          <p className="type-eyebrow text-muted">{t("citiesEyebrow")}</p>
          <h2 id="sec-cities" className="section-accent-bar type-h2 text-strong">
            {t("citiesTitle")}
          </h2>
        </div>

        <div className="reaporta-stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
          {popularCities.map((city, idx) => (
            <Link
              key={city.id}
              href={`/prodej/vse/${city.fullSlug}`}
              className="card-interactive group relative aspect-[16/10] overflow-hidden rounded-xl border border-line-subtle bg-surface shadow-card"
            >
              <Image
                src={CITY_BACKDROPS[idx % CITY_BACKDROPS.length]!}
                alt={city.name}
                fill
                sizes="(max-width: 640px) 50vw, 280px"
                className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
              />
              <div className="scrim-photo absolute inset-0" aria-hidden="true" />
              <div className="pointer-events-none absolute top-2.5 right-2.5 z-10">
                <span className="glass-3 inline-flex h-6 items-center rounded-pill px-2.5 type-caption font-semibold text-strong tnum">
                  {formatListingCount(city.listingCount)}
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-3 text-gray-0">
                <p className="truncate type-h4 text-gray-0">{city.name}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Kompaktní pruh důvěry */}
      <section aria-labelledby="sec-trust">
        <h2 id="sec-trust" className="sr-only">
          {t("trustEyebrow")}
        </h2>
        <TrustStatsStrip
          activeListings={stats.activeListings}
          agentsCount={stats.agentsCount}
          citiesCount={stats.citiesCount}
        />
      </section>

      {/* 7. Kompaktní CTA pro makléře */}
      <section aria-labelledby="sec-cta">
        <div className="relative overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-100 to-surface p-6 shadow-2 sm:p-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <p className="type-eyebrow text-accent-text">{t("ctaEyebrow")}</p>
              <h2 id="sec-cta" className="type-h2 text-strong">
                {nbsp(t("ctaTitle"))}
              </h2>
              <p className="type-body text-body">{nbsp(t("ctaBody"))}</p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Button variant="primary" size="md" asChild>
                <Link href="/inzerce">{t("ctaPrimary")}</Link>
              </Button>
              <Button variant="secondary" size="md" asChild>
                <Link href="/o-nas">{t("ctaSecondary")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
