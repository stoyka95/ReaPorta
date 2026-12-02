import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Porovnání nemovitostí, Rychlé filtry a Bento detail (Design v2)", () => {
  test("přidá 2 nabídky do porovnání, zobrazí plovoucí CompareBar, porovná na /porovnani a ověří rychlé filtry + axe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 820 });
    await page.goto("/prodej/byty", { waitUntil: "networkidle" });

    // Ověření přítomnosti Rychlých filtrů
    const quickBar = page.getByRole("group", { name: "Rychlé filtry" });
    await expect(quickBar).toBeVisible();
    const balconyChip = quickBar.getByRole("button", { name: /S balkonem/i });
    await balconyChip.click();
    await expect(page).toHaveURL(/vybaveni=balcony/);

    // Zrušení rychlého filtru kliknutím zpět
    await balconyChip.click();

    // Přidání prvních 2 karet do porovnání
    const compareButtons = page.getByRole("button", { name: "Přidat do porovnání" });
    await expect(compareButtons.first()).toBeVisible();
    await compareButtons.nth(0).click();
    await compareButtons.nth(1).click();

    // Plovoucí lišta porovnání (CompareBar) se pružně zobrazí
    const compareBar = page.getByRole("complementary", { name: "Porovnání nabídek" });
    await expect(compareBar).toBeVisible();
    await expect(compareBar.getByRole("link", { name: "Porovnat (2)" })).toBeVisible();

    // Přechod na srovnávací tabulku /porovnani
    await compareBar.getByRole("link", { name: "Porovnat (2)" }).click();
    await expect(page).toHaveURL("/porovnani");
    await expect(
      page.getByRole("heading", { level: 1, name: "Porovnání nemovitostí" }),
    ).toBeVisible();
    await expect(page.locator("table")).toBeVisible();

    // Kontrola přístupnosti axe-core na /porovnani
    const axeRes = await new AxeBuilder({ page }).analyze();
    const severe = axeRes.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(severe).toEqual([]);

    // Vymazání porovnání
    await page.getByRole("button", { name: "Vyčistit" }).click();
    await expect(
      page.getByRole("heading", { name: "Zatím nemáte vybrané žádné nabídky k porovnání." }),
    ).toBeVisible();
  });
});
