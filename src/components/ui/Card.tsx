import * as React from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
}

const PADDING_MAP = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-5",
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ padding = "md", interactive = false, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "min-w-0 rounded-lg border border-line-subtle bg-surface shadow-card",
          interactive && "card-interactive",
          PADDING_MAP[padding],
          className,
        )}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";
