import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearViewedListings,
  readViewedListings,
  recordViewedListing,
  removeViewedListing,
  type ViewedListingItem,
} from "@/lib/browsing-history";

type InputItem = Omit<ViewedListingItem, "viewedAt"> & { viewedAt?: number };

function makeItem(index: number, overrides: Partial<InputItem> = {}): InputItem {
  return {
    id: `listing-${index}`,
    slug: `byt-praha-${index}`,
    title: `Byt 2+kk Praha ${index}`,
    price: 5_000_000 + index * 100_000,
    priceUnit: "total",
    priceOnRequest: false,
    offerType: "sale",
    category: "flat",
    city: "Praha",
    district: "Praha 2",
    usableArea: 55 + index,
    disposition: "2+kk",
    coverKey: `listings/sample-${index}`,
    blurDataUrl: null,
    ...overrides,
  };
}

function installWindowMock() {
  const store = new Map<string, string>();
  const dispatchedEvents: string[] = [];

  const localStorageMock: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };

  const windowMock = {
    localStorage: localStorageMock,
    dispatchEvent: vi.fn((event: Event) => {
      dispatchedEvents.push(event.type);
      return true;
    }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  Object.defineProperty(globalThis, "window", {
    value: windowMock,
    configurable: true,
    writable: true,
  });

  if (typeof CustomEvent === "undefined") {
    class PolyfillCustomEvent extends Event {
      detail: unknown;
      constructor(type: string, init?: CustomEventInit<unknown>) {
        super(type, init);
        this.detail = init?.detail;
      }
    }
    Object.defineProperty(globalThis, "CustomEvent", {
      value: PolyfillCustomEvent,
      configurable: true,
      writable: true,
    });
  }

  return { store, dispatchedEvents, windowMock };
}

describe("browsing-history", () => {
  let dispatchedEvents: string[];

  beforeEach(() => {
    const mock = installWindowMock();
    dispatchedEvents = mock.dispatchedEvents;
  });

  it("records viewed listings newest-first and deduplicates revisited items by moving them to the top", () => {
    recordViewedListing(makeItem(1, { viewedAt: 1_000 }));
    recordViewedListing(makeItem(2, { viewedAt: 2_000 }));
    recordViewedListing(makeItem(3, { viewedAt: 3_000 }));

    let items = readViewedListings();
    expect(items.map((item) => item.id)).toEqual(["listing-3", "listing-2", "listing-1"]);

    // Revisit listing-1 with a newer timestamp and updated title
    recordViewedListing(makeItem(1, { title: "Aktualizovaný byt 1", viewedAt: 4_000 }));

    items = readViewedListings();
    expect(items).toHaveLength(3);
    expect(items.map((item) => item.id)).toEqual(["listing-1", "listing-3", "listing-2"]);
    expect(items[0]?.title).toBe("Aktualizovaný byt 1");
    expect(dispatchedEvents.filter((name) => name === "reaporta:history-updated")).toHaveLength(4);
  });

  it("caps stored history to a maximum of 24 items", () => {
    for (let i = 1; i <= 30; i += 1) {
      recordViewedListing(makeItem(i, { viewedAt: i * 1_000 }));
    }

    const items = readViewedListings();
    expect(items).toHaveLength(24);
    expect(items[0]?.id).toBe("listing-30");
    expect(items[23]?.id).toBe("listing-7");
  });

  it("removes a single item via removeViewedListing and dispatches update event", () => {
    recordViewedListing(makeItem(1, { viewedAt: 1_000 }));
    recordViewedListing(makeItem(2, { viewedAt: 2_000 }));
    recordViewedListing(makeItem(3, { viewedAt: 3_000 }));

    const afterRemove = removeViewedListing("listing-2");
    expect(afterRemove.map((item) => item.id)).toEqual(["listing-3", "listing-1"]);
    expect(readViewedListings().map((item) => item.id)).toEqual(["listing-3", "listing-1"]);
    expect(dispatchedEvents.at(-1)).toBe("reaporta:history-updated");
  });

  it("clears all items via clearViewedListings and dispatches update event", () => {
    recordViewedListing(makeItem(1, { viewedAt: 1_000 }));
    recordViewedListing(makeItem(2, { viewedAt: 2_000 }));

    clearViewedListings();

    expect(readViewedListings()).toEqual([]);
    expect(dispatchedEvents.at(-1)).toBe("reaporta:history-updated");
  });

  it("returns empty array safely when stored JSON is corrupted", () => {
    window.localStorage.setItem("reaporta:viewed-listings:v1", "{not-valid-json");
    expect(readViewedListings()).toEqual([]);

    window.localStorage.setItem(
      "reaporta:viewed-listings:v1",
      JSON.stringify([{ id: "broken" }, makeItem(5, { viewedAt: 5_000 })]),
    );
    const items = readViewedListings();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe("listing-5");
  });
});
