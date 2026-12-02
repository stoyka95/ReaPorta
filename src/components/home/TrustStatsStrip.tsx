"use client";

import * as React from "react";
import { Building2, MapPin, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatNumber } from "@/lib/format";

export interface TrustStatsStripProps {
  activeListings: number;
  agentsCount: number;
  citiesCount: number;
}

const ANIMATION_DURATION_MS = 650;

function AnimatedStatNumber({ target, animate }: { target: number; animate: boolean }) {
  const [value, setValue] = React.useState(target);

  React.useEffect(() => {
    if (!animate || target <= 0) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    function tick(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / ANIMATION_DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    }

    setValue(0);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [animate, target]);

  return <span>{formatNumber(value)}</span>;
}

export function TrustStatsStrip({
  activeListings,
  agentsCount,
  citiesCount,
}: TrustStatsStripProps) {
  const t = useTranslations("home");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);

  React.useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldAnimate(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const stats = [
    {
      key: "listings",
      value: activeListings,
      label: t("trustListings"),
      icon: Building2,
    },
    {
      key: "agents",
      value: agentsCount,
      label: t("trustAgents"),
      icon: Users,
    },
    {
      key: "cities",
      value: citiesCount,
      label: t("trustCities"),
      icon: MapPin,
    },
  ] as const;

  return (
    <div
      ref={containerRef}
      className="bento-card relative overflow-hidden rounded-xl border border-line-subtle"
    >
      <div
        className="h-1 w-full bg-gradient-to-r from-violet-600 via-violet-500 to-violet-200"
        aria-hidden="true"
      />
      <div className="grid divide-y divide-line-subtle sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.key}
              className="flex items-center gap-4 p-5 transition-colors duration-200 hover:bg-subtle sm:p-6"
            >
              <span className="icon-well inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
                <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="type-h1 text-strong tnum">
                  <AnimatedStatNumber target={stat.value} animate={shouldAnimate} />
                </p>
                <p className="type-small text-muted">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
