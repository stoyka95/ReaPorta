# Syntéza průzkumu a implementační úkoly (Agent S1)

> **Vstupy:** `DESIGN.md` (Design v2: _Outfit_ + _PT Sans_, Bento zónování, Motion v2), `docs/research/cz-eu-portals.md`, `docs/research/global-ux-inspiration.md`, `/home/antigravity/ui-knihovny-a-inspirace.md`.

---

## Rozhodnutí o rozsahu a souladu s Design v2

Na základě průzkumu CZ/EU portálů (Sreality, Bezrealitky, UlovDomov, ImmoScout24) a globální špičky (Airbnb, Zillow, Redfin, Compass) vybíráme sadu funkcí s **nejvyšším přínosem pro uživatele**, **nulovým zásahem do DB schématu** a **plným respektem k rozpočtu JS bundlu (`/` ≤ 180 kB)**:

### Task 1 — Bento hlavička detailu, barevné zónování a finanční kontext

- **Soubory:** `src/app/(public)/nemovitost/[slug]/page.tsx`, `src/components/listing/DetailActionButtons.tsx`, `src/components/listing/MortgageCalculator.tsx`, `src/components/listing/ContactCard.tsx`
- **Specifikace dle `DESIGN.md` v2:**
  - Zabalit nadpis, adresu, cenu a 5 klíčových faktů do `.bento-card` tak, aby nadpis `h1` (písmo **Outfit**) a cena (**PT Sans** `tnum`) nikdy nesplývaly na šedém pozadí.
  - Vytvořit izolovaný `.price-highlight-box` (`--violet-50 → --gray-0`, okraj `--violet-200`) s popiskem _Kupní cena_ / _Měsíční nájemné_, oddělenou jednotkou `/ měsíc`, součtem _Celkem měsíčně vč. poplatků_ u pronájmu a proklikem _Splátka od X Kč/měs._ (`#mortgage-calc`) u prodeje.
  - Rozdělit plochý seznam parametrů podle _Miller's Law_ do 2 pojmenovaných karet (_Základní údaje_ vs. _Budova, stav a energie_) se střídavým podkladem `even:bg-subtle`.
  - Doplnit akce _Sdílet_ (s toast potvrzením), _Porovnat_ a _Tisk_ (`@media print`).

### Task 2 — Porovnání nemovitostí (`/porovnani` + `CompareBar`)

- **Soubory:** `src/lib/compare-store.ts`, `src/components/compare/CompareBar.tsx`, `src/components/compare/CompareButton.tsx`, `src/components/compare/ComparePageClient.tsx`, `src/app/(public)/porovnani/page.tsx`, `src/lib/__tests__/compare-store.test.ts`
- **Specifikace dle `DESIGN.md` v2:**
  - Klientské úložiště (`localStorage` klíč `reaporta:compare-listings:v1`, max. 4 nabídky, 0 externích závislostí, synchronizace mezi panely).
  - Tlačítko _Porovnat_ (ikona `Scale`, `.press-scale`) na `ListingCard` i v hlavičce detailu a odznak v `Navbar`.
  - Plovoucí skleněná lišta `CompareBar` (`glass-3`, `.reaporta-float-bar-enter`) dole uprostřed s miniaturami a primárním tlačítkem _Porovnat (N)_.
  - Stránka `/porovnani` s přehlednou srovnávací tabulkou zvýrazňující nejnižší cenu, nejnižší Kč/m² a největší plochu (`bg-success-bg text-success`, kontrast 4,8 : 1).

### Task 3 — Rychlé filtry (`QuickFilterBar`), fotokarusel na kartě a Motion v2 odezva

- **Soubory:** `src/components/search/QuickFilterBar.tsx`, `src/components/search/SearchPageClient.tsx`, `src/components/listing/ListingCard.tsx`, `src/components/ui/{Button,IconButton,Chip,SegmentedControl,Dialog,Drawer,Toast}.tsx`, `src/components/layout/Navbar.tsx`
- **Specifikace dle `DESIGN.md` v2:**
  - Pod `FilterBar` přidat jednoklikové chipy (_Novostavba_, _Po rekonstrukci_, _S balkonem_, _Parkování_, _Úsporné PENB A–C_) s okamžitým zápisem do URL (`nuqs`).
  - Na `ListingCard` doplnit při hoveru rychlé šipky `← / →` pro přepínání fotek přímo ve výpisu (vzor Airbnb / UlovDomov).
  - Sjednotit hmatovou odezvu `.press-scale` a pružné přechody (`--ease-spring`) napříč všemi ovládacími prvky.
