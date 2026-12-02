import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCompareListings,
  readCompareListings,
  removeCompareListing,
  toggleCompareListing,
  type CompareListingItem,
} from "../compare-store";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function makeSample(id: string, price = 6_000_000): CompareListingItem {
  return {
    id,
    slug: `nabidka-${id}`,
    title: `Prodej bytu 3+kk ${id}`,
    price,
    priceUnit: "total",
    priceOnRequest: false,
    pricePerM2: 95_000,
    offerType: "sale",
    category: "flat",
    city: "Praha",
    district: "Praha 4",
    usableArea: 68,
    disposition: "3+kk",
    condition: "new_build",
    energyClass: "B",
    amenities: ["balcony", "cellar"],
    coverKey: null,
    blurDataUrl: null,
  };
}

describe("compare-store", () => {
  beforeEach(() => {
    const storage = new MemoryStorage();
    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage: storage,
        dispatchEvent: () => true,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "CustomEvent", {
      value: class {
        type: string;
        constructor(type: string) {
          this.type = type;
        }
      },
      configurable: true,
      writable: true,
    });
  });

  it("přidá a odebere nemovitost při opakovaném přepnutí", () => {
    const a = makeSample("a");
    expect(toggleCompareListing(a).status).toBe("added");
    expect(readCompareListings()).toHaveLength(1);

    expect(toggleCompareListing(a).status).toBe("removed");
    expect(readCompareListings()).toHaveLength(0);
  });

  it("omezí porovnání maximálně na 4 položky", () => {
    toggleCompareListing(makeSample("1"));
    toggleCompareListing(makeSample("2"));
    toggleCompareListing(makeSample("3"));
    toggleCompareListing(makeSample("4"));

    const fifth = toggleCompareListing(makeSample("5"));
    expect(fifth.status).toBe("limit_reached");
    expect(readCompareListings()).toHaveLength(4);
  });

  it("podporuje odebrání jedné položky i vymazání všech", () => {
    toggleCompareListing(makeSample("1"));
    toggleCompareListing(makeSample("2"));
    removeCompareListing("1");
    expect(readCompareListings().map((i) => i.id)).toEqual(["2"]);

    clearCompareListings();
    expect(readCompareListings()).toEqual([]);
  });
});
