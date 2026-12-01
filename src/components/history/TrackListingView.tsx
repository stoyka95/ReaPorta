"use client";

import * as React from "react";
import { recordViewedListing, type ViewedListingItem } from "@/lib/browsing-history";

export interface TrackListingViewProps {
  item: Omit<ViewedListingItem, "viewedAt">;
}

export function TrackListingView({ item }: TrackListingViewProps) {
  const itemRef = React.useRef(item);
  itemRef.current = item;

  React.useEffect(() => {
    recordViewedListing(itemRef.current);
  }, [item.id]);

  return null;
}
