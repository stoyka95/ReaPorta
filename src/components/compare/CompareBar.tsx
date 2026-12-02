"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ImageOff, Scale, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useCompareListings, MAX_COMPARE_ITEMS } from "@/lib/compare-store";
import { getImageVariantUrl } from "@/lib/media-url";

export function CompareBar() {
  const t = useTranslations("compare");
  const pathname = usePathname();
  const { items, hydrated, removeItem, clearAll } = useCompareListings();

  if (!hydrated || items.length === 0 || pathname === "/porovnani") {
    return null;
  }

  return (
    <aside
      aria-label={t("barLabel")}
      className="no-print fixed right-3 bottom-4 left-3 z-40 mx-auto max-w-2xl sm:right-auto sm:left-1/2 sm:w-max sm:-translate-x-1/2"
    >
      <div className="glass-3 reaporta-float-bar-enter flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:gap-4 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="icon-well hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:inline-flex">
            <Scale className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>

          <div className="flex items-center gap-1.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="group relative h-10 w-12 shrink-0 overflow-hidden rounded-md border border-line bg-gray-100"
                title={item.title}
              >
                {item.coverKey ? (
                  <Image
                    src={getImageVariantUrl(item.coverKey, "thumb")}
                    alt={item.title}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-muted">
                    <ImageOff className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`${t("remove")}: ${item.title}`}
                  className="absolute inset-0 flex items-center justify-center bg-gray-950/65 text-gray-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            ))}
            {Array.from({ length: Math.max(0, MAX_COMPARE_ITEMS - items.length) }).map((_, idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className="hidden h-10 w-12 rounded-md border border-dashed border-line-strong bg-subtle/60 md:block"
              />
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={clearAll}
            className="press-scale rounded-md px-2 py-1.5 type-caption text-muted hover:bg-hover hover:text-strong cursor-pointer"
          >
            {t("clearAll")}
          </button>
          <Button
            variant="primary"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />}
            asChild
          >
            <Link href="/porovnani">{t("openPage", { count: items.length })}</Link>
          </Button>
        </div>
      </div>
    </aside>
  );
}
