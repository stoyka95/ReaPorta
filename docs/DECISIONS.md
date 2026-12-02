# DECISIONS.md — technická rozhodnutí a odchylky

> Zapisuj sem každou odchylku od `ARCHITECTURE.md` (jiná knihovna, jiná verze, změna schématu) a každou novou závislost. Jeden záznam = 3 řádky.

Formát:

```
## YYYY-MM-DD · Etapa N · Název rozhodnutí
Kontext: proč to vzniklo.
Rozhodnutí: co se zvolilo (a co se zamítlo).
Důsledek: co to mění.
```

---

## 2026-11-25 · Etapa 0 · Přidání `tsx`, `dotenv` a `@eslint/eslintrc` do devDependencies

Kontext: Spouštění TypeScript skriptů (`db:migrate`, `db:reset`, `db:seed`, `check:tokens`) a konfigurace ESLint 9 flat config s `eslint-config-next`.
Rozhodnutí: Přidány devDependencies `tsx`, `dotenv` a `@eslint/eslintrc`; zamítnuto spouštění skriptů přes kompilovaný JS výstup nebo `ts-node`.
Důsledek: Skripty v `scripts/*.ts` běží přímo přes `pnpm` bez dalšího build kroku a ESLint 9 korektně načítá Next.js pravidla.

## 2026-11-25 · Etapa 0 · E-maily v dev prostředí bez Mailpitu

Kontext: Zadání pro běh v sandboxu zakazuje použití Mailpitu; `docker-compose.yml` jej ponechává jen jako volitelnou službu.
Rozhodnutí: V dev prostředí běží pouze kontejner `db` (PostgreSQL 16) a odchozí e-maily se ukládají výhradně do tabulky `email_outbox`.
Důsledek: Ověřování e-mailů v testech a QA probíhá nad tabulkou `email_outbox` místo SMTP UI Mailpitu.

## 2026-11-25 · Etapa 5 · Použití `maplibre-gl` v5 místo v6

Kontext: `maplibre-gl@6` vyžaduje externí ESM worker (`maplibre-gl-worker.mjs`), což v Next.js 15 Webpack bundleru způsobovalo chybu načtení workeru v konzoli.
Rozhodnutí: Připnuta stabilní verze `maplibre-gl@^5.5.0` (5.24.1) s vestavěným workerem; v6 zamítnuta pro nekompatibilitu s výchozím Next.js bundlerem.
Důsledek: Mapa renderuje vektorové dlaždice bez chyb v konzoli a bez ručního kopírování worker souborů do `public/`.

## 2026-11-26 · Etapa 7 · Better Auth + `@node-rs/argon2` a sloupec `users.email_verified`

Kontext: Better Auth Drizzle adaptér vyžaduje boolean `email_verified` na `users` a doplňkové token sloupce na `accounts`; AC-5.6 vyžaduje hashování hesel přes Argon2id.
Rozhodnutí: Přidány knihovny `better-auth` a `@node-rs/argon2` (explicitně dle `ARCHITECTURE.md`) a migrace `0002_better_auth_columns.sql` se synchronizací `email_verified` ↔ `email_verified_at`.
Důsledek: Session jsou uloženy v PostgreSQL, hesla používají Argon2id a blokovaní/smazaní uživatelé jsou odmítnuti při přihlášení i na každém serverovém dotazu.

## 2026-11-30 · Revize UI a výkonu · Písmo `Plus Jakarta Sans`, kompaktní hustota, historie prohlížení a lokální `NuqsAdapter`

Kontext: Na základě uživatelské zpětné vazby k běžící aplikaci působil patkový `Fraunces` u názvů inzerátů příliš těžce a velké mezery/karty zhoršovaly přehlednost nad ohybem obrazovky; uživatel zároveň požádal o historii prohlížení a optimalizaci webu.
Rozhodnutí: `Fraunces` nahrazen moderním geometrickým groteskem `Plus Jakarta Sans` (`latin-ext`, váhy 500–700) v páru s `Inter`, zúžena typografická a mezerová škála, doplněna klientská historie prohlížení (`/historie` + `RecentlyViewedSection`) a `NuqsAdapter` přesunut z kořenového `layout.tsx` pouze do `render-search-page.tsx`.
Důsledek: Výrazně lepší čitelnost českých názvů a čísel, více obsahu nad ohybem (celý `ContactCard` i pruh parametrů viditelný bez rolování), menší velikost fontů i JS bundlu mimo vyhledávání a okamžitý návrat k prohlíženým nabídkám.

## 2026-12-01 · Revize Design v2 & Motion · Zónování povrchů (Bento), pružný GPU motion systém a rozšiřující realitní funkce

Kontext: Na detailu nabídky vizuálně splýval černý nadpis `h1` s černou cenou na šedém pozadí stránky; uživatel požádal o lepší barevné/povrchové rozčlenění, modernizaci všech animací podle inspirací (`Magic UI`, `Motion Primitives`, `Transitions.dev`) a doplnění funkcí po průzkumu realitních portálů.
Rozhodnutí: Rozšířen `DESIGN.md`, `tokens.css` a `globals.css` o tónované zónování (`--bg-accent-tint`, `.price-highlight-box`, `.icon-well`, `.section-accent-bar`), písma přepnuta dle přání uživatele na **`Outfit`** (nadpisy) + **`PT Sans`** (ostatní texty, UI a ceny, obě `latin-ext`) a zaveden bez-závislostní GPU CSS/React motion systém (`--ease-spring`, `.press-scale`, `.card-interactive`, `.reaporta-stagger`, `NumberTicker`) místo těžkého balíčku `framer-motion`/`motion`.
Důsledek: Jasné barevné i prostorové oddělení nadpisu, ceny a parametrů s kontrastem ≥ 4,5 : 1, plynulá pružná odezva na celém webu, zachování rozpočtu `First Load JS ≤ 180 kB` na `/` a jednotný designový rámec pro nové funkce.
