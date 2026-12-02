# DESIGN.md — ReaPorta design systém

> Zdroj pravdy pro celý vzhled aplikace. Každá hodnota barvy, písma, mezery, poloměru, stínu a pohybu pochází odsud a do kódu se dostává **jen přes tokeny** (CSS proměnné + Tailwind theme). Žádné hex hodnoty ani pixelové konstanty v komponentách.
>
> Značka: **ReaPorta** (_Rea_ = reality, _porta_ = latinsky brána, dveře). Název a logo se berou z jednoho místa (`src/config/brand.ts`, `public/brand/`). Návrh loga viz kap. 15.

---

### 1. Vize

**Klidný, vzdušný, přehledný a důvěryhodný.** Světlé rozhraní ze skla, strukturovaných Bento karet a jemných tónovaných ploch. Neutrální šedá je základ, **jedna fialová** je akcent. Fotografie nemovitostí jsou hlavní hrdina, UI je architektonicky rozčleněné pozadí, které jasně odděluje název, cenu, parametry a výzvu k akci. Osobnost nese čistá geometrická typografie nadpisů (**Plus Jakarta Sans**) v páru s **Interem** a pružná hmatová odezva pohybu.

Pocit, který má mít uživatel: _"tohle je moderní, skvěle rozčleněné a okamžitě se v tom vyznám"_, ne _"tohle je nepřehledná stěna stejného černého textu"_.

### Inspirace (jen atmosféra a UX principy, nic se nekopíruje)

| Zdroj                 | Co si z něj vzít                                                            |
| --------------------- | --------------------------------------------------------------------------- |
| Airbnb                | Jasná hierarchie karty inzerátu, velká fotka 16:10, rychlé procházení fotek |
| Linear / Origin UI    | Přesné zarovnání prvků v jednom řádku, sémantické zónování a tiché okraje   |
| Apple (iOS/visionOS)  | Skleněné plovoucí panely (`glass-1..3`), hmatová pružnost (`ease-spring`)   |
| BentoGrids / Magic UI | Bento rozčlenění hlavičky detailu, jemné zvýraznění ceny a živá čísla       |

Nekopíruj žádný skutečný web (ani logo, texty, ikony, rozvržení 1:1).

## 2. Principy

1. **Fotka je důležitější než chrome.** Okolní prvky nikdy nesoutěží s fotkou.
2. **Jedna akcentní barva, jasné zónování povrchů.** Fialová (`--violet-600`) znamená primární akci/výběr; jemný fialový tón (`--violet-50` s okrajem `--violet-200`) odděluje cenový a souhrnný blok od běžného textu, aby nadpis a cena nikdy nesplývaly.
3. **Sklo jen tam, kde plave nad něčím.** Navigace, filtry, plovoucí lišty (např. porovnání), panely nad mapou. Obsahové bloky používají strukturované **Bento karty** (`--bg-surface` / `--bg-subtle` / `--bg-accent-tint`).
4. **Čitelnost je přednost před efektem.** Text na každém povrchu musí splnit kontrast ≥ 4,5 : 1.
5. **Pohyb má fyziku a účel.** Každý klik, přepnutí tabu, otevření panelu nebo uložení má okamžitou, pružnou odezvu (`--ease-spring`, `--ease-snappy`).
6. **Čísla jsou zboží.** Cena, Kč/m², měsíční náklady, plocha a dispozice mají tabulární číslice (`tnum`) a jasné oddělení hlavní částky od jednotky (`/ měsíc`, `Kč/m²`).

## 3. Tokeny

### 3.1 Barvy

**Neutrální šedá** (lehce chladná, ladí s fialovou):

| Token        | Hex       | Použití                                                      |
| ------------ | --------- | ------------------------------------------------------------ |
| `--gray-0`   | `#FFFFFF` | karty, vstupy                                                |
| `--gray-25`  | `#FAFAFB` | jemné podkladové plochy, sudé řádky parametrů                |
| `--gray-50`  | `#F4F4F6` | pozadí stránky                                               |
| `--gray-100` | `#EBEBEF` | oddělovače, hover plochy                                     |
| `--gray-200` | `#DDDDE3` | ohraničení vstupů a karet                                    |
| `--gray-300` | `#C5C5CF` | silnější ohraničení, disabled                                |
| `--gray-400` | `#9C9CAA` | **jen dekorace** (ikony), ne text                            |
| `--gray-500` | `#6A6A7A` | tlumený text, jednotky u cen (kontrast 5,3 : 1 na bílé)      |
| `--gray-600` | `#565665` | sekundární text (kontrast 6,6 : 1 na `--violet-50`)          |
| `--gray-700` | `#3E3E4B` | běžný text                                                   |
| `--gray-800` | `#272731` | silný text                                                   |
| `--gray-900` | `#17171E` | nadpisy, hlavní čísla, pill `Prodej` (16,3 : 1 na violet-50) |
| `--gray-950` | `#0E0E13` | téměř černá (tooltipy, lightbox)                             |

**Fialový akcent:**

| Token          | Hex       | Použití                                                                         |
| -------------- | --------- | ------------------------------------------------------------------------------- |
| `--violet-50`  | `#F7F4FF` | **cenový/souhrnný Bento blok**, lůžka ikon, jemné zvýraznění řádků              |
| `--violet-100` | `#ECE6FF` | vybrané chipy, pozadí badge `Pronájem`, aktivní filtry                          |
| `--violet-200` | `#DACEFF` | okraje cenového bloku a vybraných/hoverovaných karet (`--border-accent`)        |
| `--violet-300` | `#C1AEFF` | dekorace, dropzone okraj                                                        |
| `--violet-400` | `#A184FF` | dekorace, focus halo                                                            |
| `--violet-500` | `#8560F5` | jen dekorace a grafy (kontrast 4,2 : 1 na bílé, **nepoužívat pro drobný text**) |
| `--violet-600` | `#6D3FE0` | **primární akcent**, tlačítka, akcentní proužky sekcí (bílý text 6,1 : 1)       |
| `--violet-700` | `#5B2FC2` | hover/active, ikony a nadpisy v akcentu na světlém i `violet-50` (8,1 : 1)      |
| `--violet-800` | `#482699` | text na `violet-100` (8,6 : 1) a `violet-50` (10,6 : 1)                         |
| `--violet-900` | `#331C6E` | nejtmavší akcent pro zvýrazněná čísla (13,4 : 1 na `violet-50`)                 |

**Sémantické barvy** (stavy, vždy s ikonou a textem, nikdy jen barvou):

| Role    | Text/ikona     | Pozadí         | Kontrast |
| ------- | -------------- | -------------- | -------- |
| success | `#1F7A52`      | `#E6F4EC`      | 4,8 : 1  |
| warning | `#9A5B00`      | `#FFF3DC`      | 4,9 : 1  |
| danger  | `#C42B43`      | `#FDE8EB`      | 5,1 : 1  |
| info    | `--violet-700` | `--violet-100` | 7,5 : 1  |

**Energetická třída PENB (A–G):** zobrazuje se jako **neutrální chip s barevnou tečkou**, ne jako barevný chip s textem (vyhneme se problémům s kontrastem):
`A #1F7A52 · B #5A9A3B · C #A3A82A · D #D4A017 · E #E07B1F · F #D4472B · G #B3263E`

**Sémantické role a zónování povrchů (Design v2):**

```
--bg-page         gray-50       --text-strong   gray-900
--bg-surface      gray-0        --text          gray-700
--bg-subtle       gray-25       --text-muted    gray-500
--bg-accent-tint  violet-50     --text-on-accent #FFFFFF
--bg-hover        gray-100      --accent        violet-600
--border-subtle   gray-100      --accent-hover  violet-700
--border          gray-200      --accent-soft   violet-100
--border-strong   gray-300      --accent-text   violet-700
--border-accent   violet-200    --focus-ring    violet-500
```

**Pravidla barevného rozčlenění (proti vizuálnímu splývání):**

- **Odlišení typu transakce:** `Prodej` používá architektonický tmavý štítek (`bg-gray-900 text-gray-0`, kontrast 17,8 : 1), `Pronájem` jemný fialový štítek (`bg-violet-100 text-violet-800 border-violet-200`, kontrast 8,6 : 1). Uživatel tak okamžitě rozliší prodej od pronájmu na kartě i na detailu.
- **Oddělení názvu a ceny:** Název nabídky (`h1`) a hlavní cena **nikdy neplavou vedle sebe jako dva stejné černé texty na šedém pozadí stránky**. Hlavička detailu tvoří **Bento kartu** (`bento-card`), v níž má cena vlastní tónovaný **Price Highlight Box** (`price-highlight-box`: jemný přechod `violet-50 → gray-0`, okraj `violet-200`), horní popisek (`KUPNÍ CENA` / `MĚSÍČNÍ NÁJEMNÉ`), výraznou částku a tlumenou jednotku (`/ měsíc`, `Kč/m²`) + rozpad poplatků/kauce nebo odhad splátky.
- **Členění sekcí a tabulek parametrů:** Nadpisy obsahových bloků používají levý akcentní proužek (`.section-accent-bar`) nebo ikonu v lůžku (`.icon-well`). Parametry se dělí do logických skupin (_Základní údaje_ vs. _Budova a energie_) s jemným střídáním podkladu (`--bg-subtle`) a zvýrazněním řádku při najetí.

### 3.2 Pozadí stránky ("aurora")

Pozadí stránky je `--gray-50` plus dva velmi jemné fialové rozptýlené přechody, na **samostatné fixní vrstvě** (`position: fixed; inset: 0; z-index: -1; pointer-events: none`), ne přes `background-attachment: fixed` (na mobilu je pomalé).

```css
.page-aurora {
  background:
    radial-gradient(60rem 40rem at 12% -10%, rgb(133 96 245 / 0.14), transparent 60%),
    radial-gradient(50rem 36rem at 96% 4%, rgb(193 174 255 / 0.22), transparent 55%),
    radial-gradient(40rem 30rem at 50% 110%, rgb(218 206 255 / 0.3), transparent 60%),
    var(--gray-50);
}
```

Pravidla: žádný přechod není sytější než 0,3 průhlednosti. Žádné přechody v textu nadpisů. Přechod tlačítka je nejvýš 6 % rozdíl odstínu.

### 3.3 Sklo (glass)

Tři úrovně. Používej nejnižší, která stačí.

| Úroveň    | Použití                                           | Pozadí                   | Blur  |
| --------- | ------------------------------------------------- | ------------------------ | ----- |
| `glass-1` | navigace, filtrační lišta                         | `rgb(255 255 255 / .62)` | 18 px |
| `glass-2` | plovoucí karty, panely nad mapou, kontaktní karta | `rgb(255 255 255 / .74)` | 24 px |
| `glass-3` | modály, drawery, lightbox ovládání                | `rgb(255 255 255 / .86)` | 32 px |

Každý skleněný povrch má:

- `backdrop-filter: blur(var(--glass-blur)) saturate(160%)`
- vnější světlý okraj `1px solid rgb(255 255 255 / .72)`
- **jemný vnitřní tmavý okraj** (hairline) `0 0 0 1px rgb(23 23 30 / .06)` přes box-shadow
- vrstvený stín (viz 3.4)
- horní vnitřní odlesk `inset 0 1px 0 rgb(255 255 255 / .9)`

**Povinné fallbacky:**

```css
@supports not (backdrop-filter: blur(1px)) {
  .glass-1,
  .glass-2,
  .glass-3 {
    background: rgb(255 255 255 / 0.94);
  }
}
@media (prefers-reduced-transparency: reduce) {
  .glass-1,
  .glass-2,
  .glass-3 {
    background: rgb(255 255 255 / 0.97);
    backdrop-filter: none;
  }
}
```

**Text na skle** musí mít kontrast ≥ 4,5 : 1 i nad nejtmavší částí fotky/mapy za ním. Nad fotkami se používá tmavý scrim (gradient `rgb(14 14 19 / .55)` → průhledná), ne sklo s textem.

### 3.4 Stíny (tónované do fialové, nikdy čistě černé)

```
--shadow-1: 0 1px 2px rgb(40 25 90 / .06), 0 1px 1px rgb(40 25 90 / .04);
--shadow-2: 0 2px 6px rgb(40 25 90 / .07), 0 8px 20px rgb(40 25 90 / .06);
--shadow-3: 0 4px 12px rgb(40 25 90 / .08), 0 16px 40px rgb(40 25 90 / .10);
--shadow-4: 0 8px 24px rgb(40 25 90 / .10), 0 32px 80px rgb(40 25 90 / .16);
--shadow-accent: 0 6px 18px rgb(109 63 224 / .32);   /* jen primární tlačítko */
```

### 3.5 Poloměry, mezery, vrstvy

```
Radius:  xs 6 · sm 8 · md 12 · lg 16 · xl 24 · 2xl 32 · pill 999 (px)
Spacing: základ 4 px → 0 1 2 3 4 5 6 8 10 12 16 20 24 32 (× 4 px)
Z-index: base 0 · sticky 20 · dropdown 40 · drawer 50 · modal 60 · toast 70 · tooltip 80
```

Vnořený poloměr = vnější poloměr − padding (karta `lg` s paddingem 8 má vnitřní obrázek `md`).

### 3.6 Pohyb a hmatová odezva (Motion v2)

```
--dur-fast: 120ms     (barvy, okraje, jemné hover stavy)
--dur-micro: 150ms    (hmatové stlačení tlačítek a chipů)
--dur-base: 200ms     (fade přechody, indikátory)
--dur-spring: 280ms   (zdvih karet, popovery, dialogy, kluzné pilulky)
--dur-slow: 340ms     (drawery, plovoucí lišty, rozbalení panelů)
--dur-reveal: 420ms   (jemný vstup sekcí a prvních 8 karet v mřížce)
--ease-out: cubic-bezier(.2, .8, .2, 1)
--ease-in-out: cubic-bezier(.65, 0, .35, 1)
--ease-spring: cubic-bezier(.22, 1, .36, 1)
--ease-snappy: cubic-bezier(.16, 1, .3, 1)
--ease-bounce: cubic-bezier(.34, 1.56, .64, 1)
```

- **GPU-first:** animuj výhradně `transform` a `opacity` (případně `box-shadow` a `border-color` na kartách). Nikdy neanimuj `width`, `height`, `top`, `left`.
- **Hmatová odezva (`.press-scale`):** každé interaktivní tlačítko, chip a akční ikona se při stisku jemně zmenší (`scale(0.975)`) s křivkou `--ease-snappy`.
- **Interaktivní karty (`.card-interactive`):** zdvih `translateY(-3px)`, fialově tónovaný stín `--shadow-card-hover` a nasvícení okraje `--violet-200` s křivkou `--ease-spring`; vnitřní fotka plynule přiblíží `scale(1.035)`.
- **Mikroanimace:** uložení do oblíbených / porovnání spustí pružné poskočení ikony (`.heart-pop`, `--ease-bounce`); klíčové statistiky na úvodu plynule dopočítají hodnotu (`NumberTicker`, ≤ 700 ms).
- **Vstup panelů a mřížek:** popovery (`.reaporta-panel-enter`), dialogy (`.reaporta-dialog-enter`), pravé drawery (`.reaporta-drawer-enter`) a spodní plovoucí lišty (`.reaporta-float-bar-enter`) používají pružný náběh. Mřížka výsledků používá `.reaporta-stagger` s odstupem `30 ms` max. pro prvních 8 položek.
- **Přístupnost pohybu:** `prefers-reduced-motion: reduce` vypne posuny, škálování, počítadla i odstupňované náběhy a ponechá jen okamžité prolnutí.

## 4. Typografie

### 4.1 Písma

| Role                        | Písmo       | Poznámka                                                                    |
| --------------------------- | ----------- | --------------------------------------------------------------------------- |
| Nadpisy (`display`, `h1–4`) | **Outfit**  | variabilní (váhy 500–700), čistý moderní grotesk, `letter-spacing: -0.02em` |
| Ostatní (text, UI, ceny)    | **PT Sans** | váhy 400 a 700, skvělá čitelnost českých textů i čísel (`tabular-nums`)     |

Načítání přes `next/font/google` se `subsets: ['latin', 'latin-ext']` (**nutné pro české znaky**), `display: 'swap'`, výsledek do proměnných `--font-outfit` a `--font-pt-sans`. Na `/dev/styleguide` se vykresluje věta _"Příliš žluťoučký kůň úpěl ďábelské ódy"_ v obou písmech pro kontrolu české diakritiky.

### 4.2 Škála (kompaktní, fluidní)

| Styl       | Písmo   | Velikost                                            | Řádek | Váha      |
| ---------- | ------- | --------------------------------------------------- | ----- | --------- |
| `display`  | Outfit  | `clamp(1.875rem, 1.35rem + 2.2vw, 2.875rem)`        | 1.08  | 700       |
| `h1`       | Outfit  | `clamp(1.5rem, 1.25rem + 1.1vw, 2.0625rem)`         | 1.16  | 700       |
| `h2`       | Outfit  | `clamp(1.25rem, 1.1rem + 0.65vw, 1.5625rem)`        | 1.2   | 600       |
| `h3`       | Outfit  | `1.125rem`                                          | 1.28  | 600       |
| `h4`       | Outfit  | `1rem`                                              | 1.35  | 600       |
| `body-lg`  | PT Sans | `1rem`                                              | 1.55  | 400       |
| `body`     | PT Sans | `0.9375rem`                                         | 1.55  | 400       |
| `small`    | PT Sans | `0.875rem`                                          | 1.45  | 400/700   |
| `caption`  | PT Sans | `0.75rem`                                           | 1.35  | 700       |
| `price-xl` | PT Sans | `clamp(1.5rem, 1.3rem + 0.85vw, 1.9375rem)`         | 1.12  | 700, tnum |
| `price`    | PT Sans | `1.125rem`                                          | 1.2   | 700, tnum |
| `eyebrow`  | PT Sans | `0.6875rem`, VELKÁ písmena, `letter-spacing: .08em` | 1.2   | 700       |

Pravidla: max. šířka odstavce `68ch`. Nadpisy nikdy nejsou menší než text pod nimi. Ceny: mezera mezi tisíci je **pevná nezlomitelná** (`5 990 000 Kč`, U+00A0). Čeština: žádné jednopísmenné předložky na konci řádku (použij `&nbsp;` po `k, s, v, z, o, u, a, i`).

## 5. Layout (kompaktní hustota)

- Kontejner: max. **1280 px** (výpis s mapou až **1536 px**), boční padding 16 (mobil) / 24 (tablet) / 32 (desktop).
- Breakpointy: `sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536`.
- Vertikální rytmus sekcí: 32–40 px (mobil), 44–56 px (desktop) pro rychlý přehled bez zbytečného rolování.
- Navigace: sklo `glass-1`, výška 56 px (desktop) / 52 px (mobil), po scrollu plynulé přitisknutí se stínem `shadow-1`.
- **Sjednocené řádkové zarovnání:** všechny ovládací prvky v jednom řádku (`Select`, `Combobox`, `Input`, `SegmentedControl`, `Button`) musí používat blokový `flex` (nikdy `inline-flex` pod popiskem) a shodnou velikostní třídu (`sm` 40 px · `md` 44 px · `lg` 48 px, `rounded-md`).

## 6. Komponenty

Všechny komponenty mají: výchozí, hover, active (`.press-scale`), focus-visible, disabled, loading (kde dává smysl), chybový stav. Stavy se ukazují na `/dev/styleguide`.

### Tlačítko a Vstupy

| Prvek                           | Pravidla                                                                                                                                |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                        | `primary` (`--accent`, `btn-primary-highlight`), `secondary` (`glass-2`), `ghost`, `danger`, `dangerSolid`; `sm` 36 · `md` 44 · `lg` 48 |
| `Select` / `Combobox` / `Input` | Blokový `flex`, `sm` 40 · `md` 44 (výchozí) · `lg` 48 px, `rounded-md`, popisek `mb-1.5 leading-5`, focus halo 4 px                     |
| `SegmentedControl` / `Chip`     | Pružný kluzný indikátor (`--ease-spring`), vybraný chip `bg-violet-100 border-violet-200 text-violet-800`                               |

### Karta inzerátu (`ListingCard`)

```
┌─────────────────────────────────┐
│ [Prodej / Pronájem] [Nové]  ⚖ ♡ │  ← jasně odlišený typ nabídky + porovnat / oblíbené
│        FOTKA 16:10 (← →)        │  ← při hoveru rychlé šipky a tečky galerie bez opuštění výpisu
├─────────────────────────────────┤
│ 5 990 000 Kč       76 790 Kč/m² │  ← výrazná částka + tlumená jednotka / Kč za m² v 1 řádku
│ Prodej bytu 3+kk, 78 m²         │  ← body, 500, max 2 řádky
│ ⌖ Praha 5 – Smíchov     3+kk·78 │  ← lokalita s fialovým pinem + kompaktní dispozice/plocha
│ [Balkon] [Sklep] [Výtah]   +2   │  ← vyhrazená výška řádku 1.375rem (karty drží stejnou výšku)
└─────────────────────────────────┘
```

Karta: `--bg-surface`, radius `xl`, padding 8, `.card-interactive` (pružný zdvih + fialové nasvícení okraje).

### Další komponenty a vzory pro rozšiřující funkce

- **Plovoucí lišta porovnání (`CompareBar`):** `glass-3` dole uprostřed (`.reaporta-float-bar-enter`), až 4 vybrané nabídky s miniaturou, počtem a primárním tlačítkem _Porovnat (N)_ vedoucím na `/porovnani` (srovnávací tabulka se zvýrazněním nejvýhodnější ceny, Kč/m² a plochy v `--success-bg` / `--violet-50`).
- **Rychlé předvolby filtrů (`QuickFilterBar`):** horizontální pruh jemných chipů s ikonou (_Novostavba_, _S balkonem_, _S parkováním_, _Po rekonstrukci_, _Úsporné PENB A–C_) pro filtrování jedním kliknutím.
- **Dropdown/Popover/Dialog/Drawer:** Radix primitiva, `glass-3`, pružné animace `.reaporta-panel-enter` / `.reaporta-dialog-enter` / `.reaporta-drawer-enter`.

## 7. Rozvržení hlavních stránek

**Úvodní stránka**

1. Hero: `display` nadpis, skleněný vyhledávací panel s na pixel zarovnaným řádkem `Kategorie + Lokalita + Hledat`, vpravo architektonické okno s fotkou a živým počtem nabídek.
2. Rychlé dlaždice kategorií s tónovaným lůžkem ikony (`.icon-well`) a jemným posunem šipky při hoveru.
3. _Naposledy prohlížené_ (pokud uživatel navštívil nabídky), _Nové nabídky_ a _Doporučené nabídky_.
4. _Oblíbené lokality_ (8 měst `16:10`), pruh důvěry se 3 živými počítadly (`NumberTicker` v `Plus Jakarta Sans`), CTA pro makléře a patička.

**Výpis s mapou**

- Pod navigací sticky `FilterBar` (`glass-1`, sjednocená výška prvků 44 px) + pruh rychlých filtrů.
- Desktop: split-view 55 % mřížka (`.reaporta-stagger`) / 45 % sticky mapa s propojeným zvýrazněním cenových značek.

**Detail nabídky (Bento rozčlenění — žádné splývání nadpisu a ceny)**

1. **Kompaktní fotomozaika** (`md:h-84`, 1 hlavní + 4 vedlejší, plynulý lightbox s klávesnicí a náhledovým pruhem).
2. **Bento hlavičková karta (`bento-card`, radius `xl`):**
   - **Vlevo:** štítky (`Prodej`/`Pronájem`, kategorie, PENB), jasný nadpis `h1`, adresa s fialovým pinem a akční tlačítka (_Sdílet_, _Porovnat_, _Tisk_).
   - **Vpravo:** tónovaný **Price Highlight Box** (`.price-highlight-box`: `violet-50`, okraj `violet-200`) s popiskem (`KUPNÍ CENA` / `MĚSÍČNÍ NÁJEMNÉ`), hlavní částkou s oddělenou jednotkou, cenou za m² / rozpadem poplatků a kauce (u prodeje rychlý odhad splátky hypotéky s proklikem na kalkulačku).
   - **Dole v hlavičce:** 5sloupcový pás klíčových údajů s ikonami v `.icon-well` (`Dispozice`, `Užitná plocha`, `Podlaží`, `Stav`, `Rok výstavby`).
3. **Obsahové karty s `.section-accent-bar`:** _Popis nemovitosti_, _Parametry_ (rozdělené do 2 přehledných skupin s pruhováním řádků), _Vybavení_ (tónované chipy s ikonou), _Poloha na mapě_, _Kalkulačka hypotéky a měsíčních nákladů_ (s vizuálním poměrovým pruhem jistina vs. úrok / nájem vs. poplatky), _Podobné nabídky_ a _Naposledy prohlížené_.
4. **Pravý sloupec:** sticky `ContactCard` (`glass-2`) s ověřeným odznakem makléře, odhalením telefonu a kompaktním formulářem nad ohybem obrazovky.

**Dashboard makléře a admin:** skleněný sidebar, přehledové KPI dlaždice s čísly v `Plus Jakarta Sans`, tabulky a 6krokový průvodce.

## 8. Mapa

- Knihovna MapLibre GL, styl světlý (`positron`), čtený z `NEXT_PUBLIC_MAP_STYLE_URL`.
- **Značka ceny:** pilulka `glass-3` se zkrácenou cenou (`5,99 M`, `22 tis.`), `tnum`; vybraná/hover = plná `--accent` s bílým textem a pružným zvětšením.
- **Shluk:** kruh `--violet-600` s prstencem a pružným `scale(1.08)` při hoveru.

## 9. Obrázky, ikony, ilustrace

- Ikony: **Lucide**, tah 1,75 px, velikosti 16/20/24. Žádné emoji v UI.
- Fotky: poměr `16:10` (karty), mozaika na detailu, `object-fit: cover`, `blurDataURL` placeholder, `next/image`.
- Ilustrace: pouze generované geometrické SVG ve fialové a šedé.

## 10. Stavy a mikrotexty

Oslovení **vykáním**, věcně, přátelsky, bez vykřičníků a bez omáčky. Texty výhradně v `messages/cs.json`.

| Situace           | Text                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| Prázdný výpis     | _Pro tyto parametry jsme nic nenašli._ + _Zkuste rozšířit lokalitu nebo upravit cenu._ + tlačítko _Zrušit filtry_ |
| Prázdné oblíbené  | _Zatím tu nic nemáte._ + _Srdíčkem si uložíte nabídky, ke kterým se chcete vrátit._                               |
| Prázdné porovnání | _Zatím nemáte vybrané žádné nabídky k porovnání._ + _Přidejte si až 4 nemovitosti tlačítkem Porovnat._            |
| Načítání          | skeleton, žádný text                                                                                              |
| Chyba             | _Něco se nepovedlo._ + _Zkuste to prosím znovu._ + tlačítko _Zkusit znovu_                                        |
| Odesláno          | _Zpráva je na cestě._ + _Makléř se vám ozve co nejdříve._                                                         |

Formát: `5 990 000 Kč`, `22 000 Kč/měsíc`, `78 m²`, `3+kk`, `2. patro z 5`, data `25. 11. 2026`.

## 11. Přístupnost (cíl WCAG 2.2 AA)

- Kontrast textu ≥ 4,5 : 1 (velký text a ikony nesoucí význam ≥ 3 : 1). Před použitím nové kombinace spočítej kontrast.
- Focus: viditelný vždy `outline: 2px solid var(--focus-ring); outline-offset: 2px`.
- Vše ovladatelné klávesnicí, Esc zavírá vrstvy, focus trap v modálech.
- Cíle dotyku ≥ 40–44 px. Informace nikdy jen barvou.
- `prefers-reduced-motion` a `prefers-reduced-transparency` respektovány.

## 12. Čemu se vyhnout ("AI-slop" seznam)

- Výchozí modrá z Tailwindu, náhodné duhové přechody, fialovo-růžové "AI" přechody v nadpisech.
- Splývající bloky černého textu a ceny bez povrchového nebo barevného rozčlenění.
- Sklo na všem, sklo ve skle.
- Zbytečné rotující blobby, nekonečné pulzování a pomalé animace blokující čtení.
- Hex hodnoty v komponentách (jen tokeny z `tokens.css`).

## 13. Vizuální QA (po každé etapě, která mění UI)

Agent pořídí snímky v rozlišeních **390×844, 768×1024, 1280×800, 1536×960** a ohodnotí je podle rubriky. Cíl: každé kritérium ≥ 4 z 5, jinak oprava před commitem.

| Kritérium    | Otázka                                                                           |
| ------------ | -------------------------------------------------------------------------------- |
| Hierarchie   | Je název, cenový blok, parametry a hlavní akce vizuálně i barevně jasně oddělen? |
| Vzduch       | Jsou mezery kompaktní, konzistentní (násobky 4 px) a přehledné nad ohybem?       |
| Typografie   | Pracuje Plus Jakarta Sans v nadpisech a Inter s `tnum` v číslech a tabulkách?    |
| Barva        | Pomáhá `violet-50/100` a `gray-25/900` čitelnému zónování s kontrastem ≥ 4,5:1?  |
| Pohyb        | Mají prvky plynulou pružnou odezvu (`ease-spring`, `press-scale`) bez trhání?    |
| Fotky        | Jsou fotky v poměru 16:10 čisté, bez deformací a skoků layoutu?                  |
| Stavy        | Existují hover, active, focus, loading, prázdný a chybový stav?                  |
| Konzistence  | Mají řádkové vstupy a tlačítka stejnou výšku a sedí nové funkce do Design v2?    |
| Responzivita | Nic nepřetéká na 390–1536 px, nic se nepřekrývá?                                 |
| Detail       | Stíny, tónované okraje, lůžka ikon a akcentní proužky drží jednotný rukopis?     |

## 14. Kód tokenů

`src/styles/tokens.css` (jediné místo s hodnotami):

```css
:root {
  --gray-0: #ffffff;
  --gray-25: #fafafb;
  --gray-50: #f4f4f6;
  --gray-100: #ebebef;
  --gray-200: #dddde3;
  --gray-300: #c5c5cf;
  --gray-400: #9c9caa;
  --gray-500: #6a6a7a;
  --gray-600: #565665;
  --gray-700: #3e3e4b;
  --gray-800: #272731;
  --gray-900: #17171e;
  --gray-950: #0e0e13;

  --violet-50: #f7f4ff;
  --violet-100: #ece6ff;
  --violet-200: #daceff;
  --violet-300: #c1aeff;
  --violet-400: #a184ff;
  --violet-500: #8560f5;
  --violet-600: #6d3fe0;
  --violet-700: #5b2fc2;
  --violet-800: #482699;
  --violet-900: #331c6e;

  --success: #1f7a52;
  --success-bg: #e6f4ec;
  --warning: #9a5b00;
  --warning-bg: #fff3dc;
  --danger: #c42b43;
  --danger-bg: #fde8eb;

  --bg-page: var(--gray-50);
  --bg-surface: var(--gray-0);
  --bg-subtle: var(--gray-25);
  --bg-hover: var(--gray-100);
  --text-strong: var(--gray-900);
  --text: var(--gray-700);
  --text-muted: var(--gray-500);
  --text-on-accent: #ffffff;
  --border-subtle: var(--gray-100);
  --border: var(--gray-200);
  --border-strong: var(--gray-300);
  --accent: var(--violet-600);
  --accent-hover: var(--violet-700);
  --accent-soft: var(--violet-100);
  --accent-text: var(--violet-700);
  --focus-ring: var(--violet-500);

  --glass-1: rgb(255 255 255 / 0.62);
  --glass-2: rgb(255 255 255 / 0.74);
  --glass-3: rgb(255 255 255 / 0.86);
  --glass-border: rgb(255 255 255 / 0.72);
  --glass-hairline: rgb(23 23 30 / 0.06);
  --glass-blur-1: 18px;
  --glass-blur-2: 24px;
  --glass-blur-3: 32px;

  --shadow-1: 0 1px 2px rgb(40 25 90 / 0.06), 0 1px 1px rgb(40 25 90 / 0.04);
  --shadow-2: 0 2px 6px rgb(40 25 90 / 0.07), 0 8px 20px rgb(40 25 90 / 0.06);
  --shadow-3: 0 4px 12px rgb(40 25 90 / 0.08), 0 16px 40px rgb(40 25 90 / 0.1);
  --shadow-4: 0 8px 24px rgb(40 25 90 / 0.1), 0 32px 80px rgb(40 25 90 / 0.16);
  --shadow-accent: 0 6px 18px rgb(109 63 224 / 0.32);

  --radius-xs: 6px;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-2xl: 32px;
  --radius-pill: 999px;

  --dur-fast: 120ms;
  --dur-base: 200ms;
  --dur-slow: 320ms;
  --ease-out: cubic-bezier(0.2, 0.8, 0.2, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
}
```

`src/app/globals.css` (Tailwind v4, mapování tokenů do utilit):

```css
@import "tailwindcss";
@import "../styles/tokens.css";

@theme inline {
  --color-page: var(--bg-page);
  --color-surface: var(--bg-surface);
  --color-subtle: var(--bg-subtle);
  --color-strong: var(--text-strong);
  --color-body: var(--text);
  --color-muted: var(--text-muted);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-soft: var(--accent-soft);
  --color-line: var(--border);
  --color-danger: var(--danger);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --font-display: var(--font-fraunces), ui-serif, Georgia, serif;
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --radius-md: var(--radius-md);
  --radius-lg: var(--radius-lg);
  --radius-xl: var(--radius-xl);
  --shadow-card: var(--shadow-1);
  --shadow-float: var(--shadow-3);
  --ease-out: var(--ease-out);
}

@layer components {
  .glass-1 {
    background: var(--glass-1);
    backdrop-filter: blur(var(--glass-blur-1)) saturate(160%);
    border: 1px solid var(--glass-border);
    box-shadow:
      0 0 0 1px var(--glass-hairline),
      inset 0 1px 0 rgb(255 255 255 / 0.9),
      var(--shadow-2);
  }
  .glass-2 {
    background: var(--glass-2);
    backdrop-filter: blur(var(--glass-blur-2)) saturate(160%);
    border: 1px solid var(--glass-border);
    box-shadow:
      0 0 0 1px var(--glass-hairline),
      inset 0 1px 0 rgb(255 255 255 / 0.9),
      var(--shadow-3);
  }
  .glass-3 {
    background: var(--glass-3);
    backdrop-filter: blur(var(--glass-blur-3)) saturate(160%);
    border: 1px solid var(--glass-border);
    box-shadow:
      0 0 0 1px var(--glass-hairline),
      inset 0 1px 0 rgb(255 255 255 / 0.9),
      var(--shadow-4);
  }
}
```

Pravidlo pro kód: pokud token chybí, **přidej ho sem** (s odůvodněním v commitu), nepiš hodnotu přímo do komponenty.

## 15. Logo a značka

**Název:** ReaPorta. _Rea_ odkazuje na reality, _porta_ je latinsky brána, dveře: místo, kterým se vstupuje domů. To je hlavní myšlenka, ze které logo vychází.

### Zadání pro logo

Navrhni logo, které je **jednoduché, zapamatovatelné a vypadá drahé**. Hodí se k světlému skleněnému designu, fialovému akcentu a serifovému písmu Fraunces.

**Tři směry (vytvoř všechny tři jako SVG, pak vyber jeden):**

| Směr                     | Myšlenka                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| A. **Oblouk-brána**      | Monogram **R**, jehož otevřená část (counter) tvoří klenutý vchod. Brána = _porta_.                                       |
| B. **Oblouk + bod**      | Klenutý vchod s malým kruhem uvnitř (bod na mapě i světlo v okně). Reality + poloha.                                      |
| C. **Skleněná dlaždice** | Zaoblený čtverec ve stylu aplikační ikony s klenutým výřezem a jemným přechodem fialové. Přímo vychází z designu "glass". |

**Pravidla pro všechny směry:**

- Znak (mark) tvoří **jedna až dvě základní geometrické tvary** (oblouk, kruh, zaoblený čtverec). Žádné drobné detaily.
- Funguje v **jedné barvě** (čistě černá, čistě bílá, `--violet-600`) a čte se v 16 × 16 px (favicon).
- Barvy jen z palety: `--violet-600` jako hlavní, `--gray-900` pro text, volitelně jemný přechod `--violet-500` → `--violet-700` ve znaku (ne v textu).
- **Žádné klišé:** obrys domečku se střechou, klíč, obecná špendlíková značka, lupa, náhodné "AI" jiskry.
- **Nekopíruj** a ani se nepřibližuj logu žádného existujícího realitního ani jiného portálu. Před výběrem proveď kontrolu: znak by nesměl při pohledu na 16 px připomínat známé logo.
- Logo musí vypadat dobře na světlém pozadí, na skle (`glass-1`), na fotce se scrimem a na tmavém pozadí (`--gray-900`).

### Slovní značka (wordmark)

- Text **ReaPorta** (jedno slovo, velké R a P), Fraunces váha 600, `letter-spacing: -0.02em`.
- Doporučená varianta: celé slovo `--gray-900`, ve znaku fialová. Alternativa: "Rea" v `--gray-900` a "Porta" v `--violet-700`, pokud obstojí kontrast.
- Text ve finálních SVG **převeď na křivky** (z fontu Fraunces, např. přes `fonttools` nebo `opentype.js`), aby logo nezáviselo na načtení fontu. Zdrojový font je licencovaný pod SIL OFL.

### Varianty a soubory (`public/brand/`)

| Soubor                                                       | Použití                                                          |
| ------------------------------------------------------------ | ---------------------------------------------------------------- |
| `logo-mark.svg`                                              | samotný znak (navigace na mobilu, avatar, ikona)                 |
| `logo-full.svg`                                              | znak + slovní značka vodorovně (navigace, patička, e-maily)      |
| `logo-mark-mono-dark.svg`, `logo-mark-mono-light.svg`        | jednobarevné verze                                               |
| `logo-full-mono-dark.svg`, `logo-full-mono-light.svg`        | jednobarevné verze                                               |
| `favicon.svg` + `favicon.ico` (16/32/48)                     | záložka                                                          |
| `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` | mobilní ikony (znak na `--violet-600` nebo `--gray-0` s okrajem) |
| `og-default.png` (1200×630)                                  | výchozí sdílený obrázek (aurora pozadí, logo, claim)             |
| `alternatives/`                                              | zbývající dva nevybrané směry                                    |

Do kódu patří komponenty `Logo` a `LogoMark` (`src/components/brand`), které berou barvy z tokenů (`currentColor`) a mají prop `variant: 'full' | 'mark'`. Navigace: výška loga 32 px (desktop) / 28 px (mobil), znak a text jsou jeden odkaz na `/`, `aria-label="ReaPorta, úvodní stránka"`.

### Ochranná zóna a minimální velikost

- Volný prostor kolem loga je alespoň **polovina výšky znaku**.
- Minimální velikost: znak 16 px, plné logo 96 px na šířku.
- Nedeformovat, neotáčet, nepřidávat stíny ani efekty (výjimka: jemný přechod uvnitř znaku popsaný výše).

### Postup (povinný, zapsat do `docs/BRAND.md`)

1. Vytvoř 3 směry jako samostatné SVG (ručně psané cesty, žádné trasování rastru).
2. Vykresli kontaktní arch: každý směr ve velikostech 16, 32, 64, 256 px na čtyřech pozadích (světlé, sklo, fotka, tmavé).
3. Ohodnoť podle kritérií (1–5): **rozpoznatelnost, čitelnost v malém, originalita, soulad s designem, jednoduchost**. Vyber nejlepší směr a zdůvodni ho v `docs/BRAND.md` (3–5 vět).
4. Dopracuj vybraný směr (optická korekce, zarovnání na mřížku, kontrola křivek), vytvoř všechny soubory z tabulky, vlož do navigace, patičky, favicon a e-mailů.
5. Přidej logo na `/dev/styleguide` (všechny varianty a pozadí).
