"use client";

import * as React from "react";
import { Check, Printer, Share2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

export interface DetailActionButtonsProps {
  shareLabel: string;
  linkCopiedText: string;
  printLabel: string;
  title?: string;
  className?: string;
}

export function DetailActionButtons({
  shareLabel,
  linkCopiedText,
  printLabel,
  title,
  className,
}: DetailActionButtonsProps) {
  const { push } = useToast();
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function markCopied() {
    setCopied(true);
    push({ tone: "success", title: linkCopiedText });
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  async function handleShare() {
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        markCopied();
        return;
      } catch {
        // Pokračujeme na záložní sdílení
      }
    }

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: title ?? document.title,
          url,
        });
        markCopied();
      } catch {
        // Uživatel sdílení zrušil
      }
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className={cn("no-print flex flex-wrap items-center gap-2", className)}>
      <button
        type="button"
        onClick={() => {
          void handleShare();
        }}
        className="press-scale inline-flex h-8.5 items-center gap-1.5 rounded-pill border border-line bg-surface px-3 type-caption font-medium text-body hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800 cursor-pointer"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-success" strokeWidth={2} aria-hidden="true" />
        ) : (
          <Share2 className="h-3.5 w-3.5 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
        )}
        <span>{shareLabel}</span>
      </button>

      <button
        type="button"
        onClick={handlePrint}
        className="press-scale inline-flex h-8.5 items-center gap-1.5 rounded-pill border border-line bg-surface px-3 type-caption font-medium text-body hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800 cursor-pointer"
      >
        <Printer className="h-3.5 w-3.5 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
        <span>{printLabel}</span>
      </button>
    </div>
  );
}
