# PERF.md — Měření výkonu, EXPLAIN ANALYZE, bundle a bezpečnostní audit

Měřeno v rámci **Etapy 11** (`2026-11-26`) nad produkčním buildem Next.js 15 (`pnpm build` + `pnpm start`) a PostgreSQL 16 (Docker `reaporta-db-1`).

---

## 1. Databázové dotazy — `EXPLAIN (ANALYZE, BUFFERS)`

Skript: `pnpm exec tsx scripts/perf-explain.ts` (měřeno nad `reaporta_dev` se 400 inzeráty a nad `reaporta_test` dočasně naplněnou **10 000 aktivními inzeráty**; po měření byla testovací data automaticky vyčištěna).

| Dotaz                                                                             | 400 inzerátů | 10 000 inzerátů | Použitý plán (10 000 řádků)                                                | Cíl (AC-2.6)      |
| --------------------------------------------------------------------------------- | -----------: | --------------: | -------------------------------------------------------------------------- | ----------------- |
| 1. Prodej bytů v Praze (`price ≤ 12 M`, `ORDER BY published_at DESC`, `LIMIT 24`) |    `0,81 ms` |   **`8,92 ms`** | Hash Join (`locations` + `listings`), Top-N Heapsort                       | ≤ 300 ms (**OK**) |
| 2. Fulltext + vybavení (`search_text` GIN + `amenities` GIN)                      |    `0,29 ms` |  **`10,05 ms`** | Bitmap Index Scan (`400`) / Seq Scan + Top-N (`10 000`)                    | ≤ 300 ms (**OK**) |
| 3. Mapa bbox Praha a okolí (max 2 000 bodů)                                       |    `0,17 ms` |   **`2,96 ms`** | `BitmapAnd` (`listings_lat_lng_idx` + `listings_status_offer_cat_pub_idx`) | ≤ 300 ms (**OK**) |
| 4. Našeptávač lokalit (`pg_trgm` + `immutable_unaccent`)                          |    `0,59 ms` |   **`0,66 ms`** | `BitmapOr` přes `locations_name_unaccent_trgm_idx`                         | ≤ 100 ms (**OK**) |
| 5. Detail nabídky podle slugu (`UNIQUE` index + join agent/agency)                |    `0,18 ms` |   **`0,14 ms`** | `Index Scan using listings_slug_unique` + PK lookups                       | ≤ 50 ms (**OK**)  |

**Závěr DB:** Nejpomalejší měřený dotaz nad 10 000 aktivními inzeráty trvá **`10,05 ms`**, tj. **30× rychleji** než limit `300 ms` v `ARCHITECTURE.md` kap. 5. Žádné další indexy nebyly potřeba; všechny existující indexy (kompozitní `listings_status_offer_cat_pub_idx`, `listings_lat_lng_idx`, `listings_amenities_gin_idx`, `listings_search_text_gin_idx`, `locations_name_unaccent_trgm_idx`, `listings_slug_unique`) pokrývají produkční přístupové vzory.

---

## 2. Velikost JS bundlu (`pnpm build` — po revizi a optimalizaci `2026-11-30`)

| Routa                                                 |  Route JS | First Load JS (gzip) | Rozpočet (`ARCHITECTURE.md` kap. 10) | Stav                                  |
| ----------------------------------------------------- | --------: | -------------------: | ------------------------------------ | ------------------------------------- |
| `/` (úvodní stránka, ISR 60 s)                        | `2,22 kB` |         **`174 kB`** | ≤ 180 kB                             | **OK** (−6 kB rezerva; dříve 188 kB)  |
| `/prodej/[category]/[[...lokalita]]` (výpis bez mapy) |   `157 B` |         **`209 kB`** | ≤ 260 kB                             | **OK** (−51 kB rezerva; dříve 216 kB) |
| `/pronajem/[category]/[[...lokalita]]`                |   `156 B` |         **`209 kB`** | ≤ 260 kB                             | **OK** (−51 kB rezerva; dříve 216 kB) |
| `/nemovitost/[slug]` (detail + historie prohlížení)   | `9,70 kB` |         **`213 kB`** | —                                    | **OK**                                |
| `/historie` (historie prohlížení)                     | `9,02 kB` |         **`187 kB`** | —                                    | **OK**                                |
| `/dashboard`                                          |   `150 B` |         **`175 kB`** | —                                    | **OK**                                |
| `/admin`                                              |   `146 B` |         **`169 kB`** | —                                    | **OK**                                |
| Sdílený základ (`First Load JS shared by all`)        |         — |         **`103 kB`** | —                                    | **OK**                                |

**Provedené optimalizace (`2026-11-30`):**

- Odstranění klientských barrel importů `@/components/ui` z kořenového layoutu (`SessionProvider`, `error.tsx`, `Navbar`) a veřejných stránek — snížení `First Load JS` na `/` z `188 kB` na **`174 kB`** (pod přísný limit `180 kB` i přes přidání modulu _Historie prohlížení_).
- Modul `src/lib/browsing-history.ts` používá lehký typový guard bez klientského importu `zod` (`0 kB` externích závislostí navíc).
- Přechod na jednosouborová variabilní písma `Plus Jakarta Sans` + `Inter` (`display: "swap"`, `latin-ext`), `optimizePackageImports` pro `lucide-react` a `@radix-ui/*` a `minimumCacheTTL: 31536000` u optimalizovaných WebP obrázků.

---

## 3. Core Web Vitals (lokální produkční build, mobilní viewport `390×844` @2x)

Skript: `pnpm exec tsx scripts/perf-vitals.ts` (Playwright Chromium, viewport `390×844` @2x, po zahřátí ISR cache):

| Stránka                       |        LCP (cíl ≤ 2 500 ms) |      CLS (cíl ≤ 0,05) |            FCP |          DCL | Max Long Task |
| ----------------------------- | --------------------------: | --------------------: | -------------: | -----------: | ------------: |
| Úvodní stránka (`/`)          |       **`376 ms`** (**OK**) |      **`0`** (**OK**) |       `376 ms` |     `560 ms` |      `161 ms` |
| Výpis (`/prodej/byty`)        |       **`468 ms`** (**OK**) | **`0,0129`** (**OK**) |       `468 ms` |     `448 ms` |      `130 ms` |
| Historie (`/historie`)        |       **`236 ms`** (**OK**) | **`0,0171`** (**OK**) |       `236 ms` |      `76 ms` |       `87 ms` |
| Detail (`/nemovitost/[slug]`) | **`696–2 220 ms`** (**OK**) | **`0,0004`** (**OK**) | `696–2 220 ms` | `576–733 ms` | MapLibre init |

**Poznámka k Long Tasks a Lighthouse:**

- V bezhlavém sandboxu bez externího balíčku `lighthouse` (přidávání nových závislostí je omezeno pravidly `AGENTS.md`) probíhá měření Core Web Vitals přímo přes Chromium `PerformanceObserver` (`PERF_CPU_THROTTLE=4` lze zapnout mimo kontejnerové VM s hypervizorovým clock-skew).
- LCP na `/`, `/prodej/byty` i `/historie` se drží na **`236–468 ms`** a CLS na všech trasách je **`0–0,0171`** (hluboko pod limitem `0,05`).

---

## 4. Bezpečnostní kontrola a `pnpm audit --prod`

### Implementované vrstvy (`ARCHITECTURE.md` kap. 11)

- **HTTP hlavičky (`next.config.ts`):** `Content-Security-Policy` (povoluje vlastní původ + `tiles.openfreemap.org` a `worker-src 'self' blob:` pro MapLibre), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: SAMEORIGIN`, a v produkci `Strict-Transport-Security`. Ověřeno automatickým E2E testem (`e2e/cross-cutting.spec.ts`).
- **Tajemství (`pnpm check:secrets`):** `scripts/check-secrets.ts` kontroluje repozitář na vzory API klíčů a privátních klíčů — **0 nálezů**. `.env` není sledováno Gitem.
- **Upload (`POST /api/upload`):** ověření magic bytes (`image-upload.ts`), limit 12 MB/soubor a 40 souborů/inzerát, re-enkódování přes `sharp` s otočením a odstraněním EXIF/GPS (testováno ve Vitestu `image-upload.test.ts`).
- **Rate limity (`rate_limits` v DB):** přihlášení (5 chybných / 15 min → 429), registrace (10/h), reset hesla (5/h), poptávky (5/h), odhalení telefonu (20/h).
- **RBAC & IDOR:** `requireUser`, `requireAgent`, `requireAdmin`, `assertOwnsListingForUser` ověřeny integračními i Playwright testy (403 na všech `/api/admin/**` a `/admin/**` pro neadminy i IDOR pro makléře).

### Výsledek `pnpm audit --prod` (2026-11-26)

Nalezeno **7 upozornění** (2 moderate, 4 high, 1 critical) v nainstalovaných verzích balíčků:

1. **`maplibre-gl` (critical):** XSS sanitizer bypass v `DOM.sanitize()` — v ReaPorta se do MapLibre předávají výhradně statické texty a vlastní React/HTML elementy bez uživatelského HTML; před ostrým nasazením aktualizovat na opravenou patch verzi.
2. **`drizzle-orm` (high):** SQL injection přes neošetřené SQL identifikátory — v celé aplikaci jsou všechny názvy tabulek/sloupců statické ze schématu, nikdy z uživatelského vstupu.
3. **`zod` (high):** vyčerpání paměti u nadměrných kolekcí — všechny pole a stringy v Zod schématech mají explicitní `.max(...)` limity.
4. **`postcss` (2× high, 2× moderate, tranzitivně z `next`):** zranitelnosti při zpracování nedůvěryhodného CSS / `sourceMappingURL` — PostCSS běží výhradně při buildu nad vlastními CSS soubory v repozitáři, nikdy nad uživatelskými daty.
