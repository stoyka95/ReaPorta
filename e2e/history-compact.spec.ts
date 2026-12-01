import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Historie prohlížení & kompaktní zobrazení", () => {
  test("ukládá navštívené nabídky, zobrazuje badge v navigaci, sekci Naposledy prohlížené i stránku /historie + axe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/prodej/byty", { waitUntil: "domcontentloaded" });

    // Získat 2 různé aktivní nabídky z výpisu
    const cardLinks = page.locator('article h3 a[href^="/nemovitost/"]');
    await expect(cardLinks.nth(1)).toBeVisible({ timeout: 15_000 });
    const href1 = await cardLinks.nth(0).getAttribute("href");
    const title1 = (await cardLinks.nth(0).innerText()).trim();
    const href2 = await cardLinks.nth(1).getAttribute("href");
    const title2 = (await cardLinks.nth(1).innerText()).trim();
    expect(href1 && href2 && href1 !== href2).toBeTruthy();

    // 1. Otevřít první nabídku a ověřit kompaktnost ContactCard nad ohybem
    await page.goto(href1!, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const submitBtn = page.getByRole("button", { name: /Odeslat zprávu/i });
    await expect(submitBtn).toBeVisible();

    // 2. Otevřít druhou nabídku -> v sekci Naposledy prohlížené se ukáže první nabídka
    await page.goto(href2!, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Naposledy prohlížené" })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(title1).first()).toBeVisible();

    // Ověřit odkaz Historie v horní navigaci s počtem 2
    const navHistoryLink = page.locator('header a[href="/historie"]').first();
    await expect(navHistoryLink).toBeVisible();
    await expect(navHistoryLink).toContainText("2");

    // 3. Přejít na /historie a zkontrolovat obě položky + axe přístupnost
    await navHistoryLink.click();
    await expect(page).toHaveURL(/\/historie$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Historie prohlížení" }),
    ).toBeVisible();
    await expect(page.getByText(title2).first()).toBeVisible();
    await expect(page.getByText(title1).first()).toBeVisible();

    const axeRes = await new AxeBuilder({ page }).analyze();
    expect(
      axeRes.violations.filter((v) => v.impact === "critical" || v.impact === "serious"),
    ).toEqual([]);

    // 4. Odebrat jednu položku a následně vymazat celou historii
    await page.getByRole("button", { name: "Odebrat z historie" }).first().click();
    await expect(navHistoryLink).toContainText("1");

    await page.getByRole("button", { name: "Vymazat historii" }).click();
    await expect(page.getByText("Zatím jste si neprohlédli žádnou nemovitost.")).toBeVisible();
  });
});
