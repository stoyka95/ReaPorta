"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

const NBSP = "\u00A0";

export interface NumberTickerProps {
  value: number;
  startValue?: number;
  durationMs?: number;
  decimalPlaces?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

function formatTickerValue(num: number, decimalPlaces: number): string {
  const factor = Math.pow(10, decimalPlaces);
  const rounded = Math.round(num * factor) / factor;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return new Intl.NumberFormat("cs-CZ", {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  })
    .format(normalized)
    .replace(/\s/g, NBSP);
}

export function NumberTicker({
  value,
  startValue = 0,
  durationMs = 650,
  decimalPlaces = 0,
  prefix,
  suffix,
  className,
}: NumberTickerProps) {
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = React.useRef(false);
  const [animatedValue, setAnimatedValue] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (hasAnimatedRef.current) return;
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (
      prefersReducedMotion ||
      typeof IntersectionObserver === "undefined" ||
      startValue === value ||
      durationMs <= 0
    ) {
      hasAnimatedRef.current = true;
      return;
    }

    let rafId = 0;
    let localStarted = false;
    let completed = false;

    const startAnimation = () => {
      if (localStarted || hasAnimatedRef.current) return;
      localStarted = true;
      let startTime: number | null = null;

      const step = (now: number) => {
        if (startTime === null) {
          startTime = now;
        }
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = startValue + (value - startValue) * eased;

        if (t >= 1) {
          completed = true;
          hasAnimatedRef.current = true;
          setAnimatedValue(null);
          return;
        }

        setAnimatedValue(current);
        rafId = window.requestAnimationFrame(step);
      };

      setAnimatedValue(startValue);
      rafId = window.requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            observer.disconnect();
            startAnimation();
            break;
          }
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      if (!completed) {
        setAnimatedValue(null);
      }
    };
  }, [value, startValue, durationMs]);

  const currentNumber = animatedValue ?? value;
  const formatted = formatTickerValue(currentNumber, decimalPlaces);

  return (
    <span ref={ref} className={cn("tnum", className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
