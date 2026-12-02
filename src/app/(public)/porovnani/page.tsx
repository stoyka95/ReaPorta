import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ComparePageClient } from "@/components/compare/ComparePageClient";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("compare");
  return {
    title: t("pageTitle"),
    description: t("pageSubtitle"),
    robots: { index: false, follow: true },
  };
}

export default async function ComparePage() {
  const t = await getTranslations("compare");

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Úvod", href: "/" }, { label: t("pageTitle") }]} />
      <ComparePageClient />
    </div>
  );
}
