"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Clock,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Scale,
  ShieldCheck,
  User,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/Logo";
import { useSession } from "@/components/auth/SessionProvider";
import { useViewedListings } from "@/lib/browsing-history";
import { useCompareListings } from "@/lib/compare-store";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "@/components/ui/Drawer";
import { IconButton } from "@/components/ui/IconButton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/Popover";
import { cn } from "@/lib/cn";

export function Navbar() {
  const t = useTranslations("nav");
  const tHistory = useTranslations("history");
  const tCompare = useTranslations("compare");
  const pathname = usePathname();
  const router = useRouter();
  const { user, favoriteIds, signOut } = useSession();
  const { items: historyItems, hydrated: historyHydrated } = useViewedListings();
  const { items: compareItems, hydrated: compareHydrated } = useCompareListings();
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  const historyCount = historyHydrated ? historyItems.length : 0;
  const compareCount = compareHydrated ? compareItems.length : 0;

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "/prodej/vse", label: t("sale"), active: pathname.startsWith("/prodej") },
    { href: "/pronajem/vse", label: t("rent"), active: pathname.startsWith("/pronajem") },
    {
      href: "/makleri",
      label: t("agents"),
      active: pathname.startsWith("/makleri") || pathname.startsWith("/agentury"),
    },
    { href: "/inzerce", label: t("advertise"), active: pathname.startsWith("/inzerce") },
  ];

  async function handleSignOut() {
    setMenuOpen(false);
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header
      className={cn(
        "glass-1 sticky top-0 z-20 transition-[height,box-shadow] duration-200 ease-out",
        scrolled ? "h-12 sm:h-14 shadow-card" : "h-13 sm:h-14",
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={t("homeLabel")}
          className="inline-flex items-center rounded-md py-1"
        >
          <Logo variant="full" size="sm" />
        </Link>

        <nav aria-label="Hlavní navigace" className="hidden items-center gap-0.5 lg:flex">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex h-9 items-center whitespace-nowrap rounded-md px-3 type-small font-medium transition-colors duration-150",
                item.active
                  ? "bg-violet-100 text-violet-800"
                  : "text-body hover:bg-hover hover:text-strong",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-1.5 lg:flex">
          {compareCount > 0 || pathname === "/porovnani" ? (
            <Link
              href="/porovnani"
              className={cn(
                "press-scale inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 type-small font-bold",
                pathname === "/porovnani"
                  ? "bg-violet-100 text-violet-800"
                  : "text-body hover:bg-hover hover:text-strong",
              )}
            >
              <Scale className="h-4 w-4 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
              <span>{tCompare("navLabel")}</span>
              {compareCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-violet-100 px-1.5 type-caption text-violet-800 tnum">
                  {compareCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          <Link
            href="/historie"
            className={cn(
              "press-scale inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 type-small font-bold",
              pathname === "/historie"
                ? "bg-violet-100 text-violet-800"
                : "text-body hover:bg-hover hover:text-strong",
            )}
          >
            <Clock className="h-4 w-4 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
            <span>{tHistory("navLabel")}</span>
            {historyCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-violet-100 px-1.5 type-caption text-violet-800 tnum">
                {historyCount}
              </span>
            ) : null}
          </Link>

          {user ? (
            <>
              <Link
                href="/ucet/oblibene"
                className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 type-small font-medium text-body transition-colors hover:bg-hover hover:text-strong"
              >
                <Heart className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <span className="sr-only">Oblíbené nabídky: </span>
                <span className="tnum">{favoriteIds.size}</span>
              </Link>

              {user.role === "agent" || user.role === "admin" ? (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/dashboard">Dashboard</Link>
                </Button>
              ) : (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/inzerce">{t("addListing")}</Link>
                </Button>
              )}

              <Popover open={menuOpen} onOpenChange={setMenuOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-2 rounded-pill border border-line bg-surface pl-1 pr-2.5 type-small font-medium text-strong transition-colors hover:bg-hover cursor-pointer"
                  >
                    <span className="sr-only">Menu účtu: </span>
                    <span aria-hidden="true">
                      <Avatar name={user.name} size="sm" />
                    </span>
                    <span className="max-w-28 truncate">{user.name}</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-60 p-1.5">
                  <div className="border-b border-line-subtle px-3 py-2">
                    <p className="truncate type-small font-semibold text-strong">{user.name}</p>
                    <p className="truncate type-caption text-muted">{user.email}</p>
                  </div>
                  <div className="mt-1 flex flex-col gap-0.5">
                    <Link
                      href="/ucet"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-9 items-center gap-2.5 rounded-md px-3 type-small text-body hover:bg-hover hover:text-strong"
                    >
                      <User className="h-4 w-4 text-muted" aria-hidden="true" />
                      <span>Můj účet</span>
                    </Link>
                    <Link
                      href="/ucet/oblibene"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-9 items-center gap-2.5 rounded-md px-3 type-small text-body hover:bg-hover hover:text-strong"
                    >
                      <Heart className="h-4 w-4 text-muted" aria-hidden="true" />
                      <span>Oblíbené ({favoriteIds.size})</span>
                    </Link>
                    <Link
                      href="/historie"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-9 items-center gap-2.5 rounded-md px-3 type-small text-body hover:bg-hover hover:text-strong"
                    >
                      <Clock className="h-4 w-4 text-muted" aria-hidden="true" />
                      <span>
                        {tHistory("navLabel")}
                        {historyCount > 0 ? ` (${historyCount})` : ""}
                      </span>
                    </Link>
                    <Link
                      href="/ucet/hledani"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-9 items-center gap-2.5 rounded-md px-3 type-small text-body hover:bg-hover hover:text-strong"
                    >
                      <Bookmark className="h-4 w-4 text-muted" aria-hidden="true" />
                      <span>Uložená hledání</span>
                    </Link>
                    {user.role === "agent" || user.role === "admin" ? (
                      <Link
                        href="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex h-9 items-center gap-2.5 rounded-md px-3 type-small text-body hover:bg-hover hover:text-strong"
                      >
                        <LayoutDashboard className="h-4 w-4 text-muted" aria-hidden="true" />
                        <span>Dashboard makléře</span>
                      </Link>
                    ) : null}
                    {user.role === "admin" ? (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex h-9 items-center gap-2.5 rounded-md px-3 type-small text-body hover:bg-hover hover:text-strong"
                      >
                        <ShieldCheck className="h-4 w-4 text-muted" aria-hidden="true" />
                        <span>Administrace</span>
                      </Link>
                    ) : null}
                  </div>
                  <div className="mt-1 border-t border-line-subtle pt-1">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex h-9 w-full items-center gap-2.5 rounded-md px-3 type-small text-danger hover:bg-danger-bg cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Odhlásit se</span>
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/inzerce">{t("addListing")}</Link>
              </Button>
              <Button variant="secondary" size="sm" asChild>
                <Link href="/prihlaseni">{t("login")}</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          <Link
            href="/historie"
            className="inline-flex h-9 items-center gap-1 rounded-md px-2 type-small font-medium text-body hover:bg-hover hover:text-strong"
          >
            <Clock className="h-4 w-4 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
            <span className="sr-only">{tHistory("navLabel")}</span>
            {historyCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-violet-100 px-1.5 type-caption font-semibold text-violet-800 tnum">
                {historyCount}
              </span>
            ) : null}
          </Link>

          <Drawer>
            <DrawerTrigger asChild>
              <IconButton variant="ghost" size="md" aria-label={t("openMenu")}>
                <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
            </DrawerTrigger>
            <DrawerContent title="Navigace" side="right" closeLabel={t("closeMenu")}>
              <nav aria-label="Mobilní navigace" className="flex flex-col gap-1">
                {links.map((item) => (
                  <DrawerClose key={item.href} asChild>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex min-h-10 items-center rounded-md px-3.5 type-body font-medium transition-colors duration-150",
                        item.active
                          ? "bg-violet-100 text-violet-800"
                          : "text-strong hover:bg-hover",
                      )}
                    >
                      {item.label}
                    </Link>
                  </DrawerClose>
                ))}

                <DrawerClose asChild>
                  <Link
                    href="/historie"
                    className={cn(
                      "flex min-h-10 items-center justify-between rounded-md px-3.5 type-body font-medium transition-colors duration-150",
                      pathname === "/historie"
                        ? "bg-violet-100 text-violet-800"
                        : "text-strong hover:bg-hover",
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Clock className="h-4 w-4 text-accent-text" aria-hidden="true" />
                      <span>{tHistory("navLabel")}</span>
                    </span>
                    {historyCount > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-violet-100 px-1.5 type-caption font-semibold text-violet-800 tnum">
                        {historyCount}
                      </span>
                    ) : null}
                  </Link>
                </DrawerClose>

                <div className="mt-3 space-y-1.5 border-t border-line-subtle pt-3">
                  {user ? (
                    <>
                      <DrawerClose asChild>
                        <Link
                          href="/ucet"
                          className="flex min-h-10 items-center gap-2.5 rounded-md px-3.5 type-body font-medium text-strong hover:bg-hover"
                        >
                          <User className="h-4 w-4 text-muted" aria-hidden="true" />
                          <span>Můj účet</span>
                        </Link>
                      </DrawerClose>
                      <DrawerClose asChild>
                        <Link
                          href="/ucet/oblibene"
                          className="flex min-h-10 items-center gap-2.5 rounded-md px-3.5 type-body font-medium text-strong hover:bg-hover"
                        >
                          <Heart className="h-4 w-4 text-accent" aria-hidden="true" />
                          <span>Oblíbené ({favoriteIds.size})</span>
                        </Link>
                      </DrawerClose>
                      <DrawerClose asChild>
                        <Link
                          href="/ucet/hledani"
                          className="flex min-h-10 items-center gap-2.5 rounded-md px-3.5 type-body font-medium text-strong hover:bg-hover"
                        >
                          <Bookmark className="h-4 w-4 text-muted" aria-hidden="true" />
                          <span>Uložená hledání</span>
                        </Link>
                      </DrawerClose>
                      {user.role === "agent" || user.role === "admin" ? (
                        <DrawerClose asChild>
                          <Link
                            href="/dashboard"
                            className="flex min-h-10 items-center gap-2.5 rounded-md px-3.5 type-body font-medium text-strong hover:bg-hover"
                          >
                            <LayoutDashboard className="h-4 w-4 text-muted" aria-hidden="true" />
                            <span>Dashboard makléře</span>
                          </Link>
                        </DrawerClose>
                      ) : null}
                      {user.role === "admin" ? (
                        <DrawerClose asChild>
                          <Link
                            href="/admin"
                            className="flex min-h-10 items-center gap-2.5 rounded-md px-3.5 type-body font-medium text-strong hover:bg-hover"
                          >
                            <ShieldCheck className="h-4 w-4 text-muted" aria-hidden="true" />
                            <span>Administrace</span>
                          </Link>
                        </DrawerClose>
                      ) : null}
                      <DrawerClose asChild>
                        <Button
                          variant="secondary"
                          size="md"
                          className="w-full"
                          onClick={handleSignOut}
                        >
                          Odhlásit se
                        </Button>
                      </DrawerClose>
                    </>
                  ) : (
                    <>
                      <DrawerClose asChild>
                        <Button variant="primary" size="md" className="w-full" asChild>
                          <Link href="/prihlaseni">{t("login")}</Link>
                        </Button>
                      </DrawerClose>
                      <DrawerClose asChild>
                        <Button variant="secondary" size="md" className="w-full" asChild>
                          <Link href="/registrace">{t("register")}</Link>
                        </Button>
                      </DrawerClose>
                    </>
                  )}
                </div>
              </nav>
            </DrawerContent>
          </Drawer>
        </div>
      </div>
    </header>
  );
}
