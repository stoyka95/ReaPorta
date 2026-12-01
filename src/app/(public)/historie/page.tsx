import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui";
import { HistoryPageClient } from "@/components/history/HistoryPageClient";

export const metadata: Metadata = {
  title: "Historie prohlížení",
  alternates: { canonical: "/historie" },
  robots: { index: false, follow: true },
};

export default function HistoryPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Úvod", href: "/" }, { label: "Historie prohlížení" }]} />
      <HistoryPageClient />
    </div>
  );
}
