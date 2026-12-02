# Globální PropTech UX a moderní UI/Motion vzory pro ReaPorta

> **Výzkumná zpráva (R2)** · Cílový repozitář: `ReaPorta` (Next.js 15 App Router, TypeScript `strict`, Tailwind CSS v4, Drizzle ORM + PostgreSQL)  
> **Vstupní zdroje:** `DESIGN.md` (Design v2), `docs/ARCHITECTURE.md`, `src/db/schema.ts`, `src/styles/tokens.css`, `src/app/globals.css`, `/home/antigravity/ui-knihovny-a-inspirace.md`, průzkum globálních portálů (**Airbnb**, **Zillow**, **Redfin**, **Compass**) a knihoven (**BentoGrids**, **Origin UI / coss ui**, **Magic UI**, **Motion Primitives**, **Transitions.dev**, **Laws of UX**).

---

## Shrnutí pro produkt a vývoj

Současné MVP ReaPorta již stojí na pevných základech: rychlé SQL dotazy (`< 11 ms` nad 10 000 inzeráty), čistý tokenový systém (`src/styles/tokens.css`), skleněné vrstvy (`glass-1..3`), Bento/Motion CSS třídy připravené v `src/app/globals.css` (`.bento-card`, `.price-highlight-box`, `.icon-well`, `.section-accent-bar`, `.press-scale`, `.card-interactive`, `.heart-pop`, `.reaporta-float-bar-enter`) a typografický pár **Plus Jakarta Sans + Inter (`tnum`)**.

Průzkum kódu zároveň ukázal důležitý fakt: **CSS třídy Designu v2 jsou již definovány v `src/app/globals.css`, ale v komponentách `src/components/` a na detailu `/nemovitost/[slug]` zatím nejsou zapojené.** Stejně tak `ListingCard`, `MortgageCalculator` a `FilterBar` zatím nevyužívají několik osvědčených konverzních a mikro-UX vzorů, které odlišují globální PropTech špičku od běžných českých inzertních webů.

Tento dokument přináší:

1. Analýzu toho, **co dělají Airbnb, Zillow, Redfin a Compass lépe** než klasické inzertní portály.
2. **Výběr UI & Motion vzorů** z uživatelského seznamu (`ui-knihovny-a-inspirace.md`), které zapadnou do světlého fialovo-šedého Designu v2 **bez „AI-slop“ přeplácanosti**.
3. **7 konkrétních interaktivních funkcí a mikro-UX vylepšení** včetně Mermaid diagramů uživatelského flow, které lze postavit čistě nad existující PostgreSQL/Drizzle databází a udrží First Load JS v rozpočtech (`≤ 180 kB` na `/`, `≤ 260 kB` na výpisu).

---

## 1. Co dělají světové PropTech portály lépe než běžné inzertní weby

Běžné realitní inzertní weby trpí třemi systémovými neduhy: **vizuální stěnou stejného černého textu**, **pasivní prezentací ceny** (jen jedno číslo bez měsíčního kontextu) a **vysokým třením při zužování a porovnávání výběru** (uživatel musí otevírat desítky záložek prohlížeče). Globální špička tyto problémy řeší následovně:

| Oblast UX                     | Běžný inzertní portál                                                           | Globální PropTech špička (**Airbnb, Zillow, Redfin, Compass**)                                                                                                                                         | Přínos pro ReaPorta                                                                |
| ----------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| **Mikrointerakce na kartě**   | Statická fotka, proklik nutný i pro zobrazení 2. fotky, nevýrazná ikona uložení | **Airbnb**: rychlé přepínání fotek přímo v kartě (šipky + tečky + swipe), optimistické srdce, max. 1–2 odznaky kvality. **Redfin**: okamžité obousměrné propojení karta ↔ cenový pin na mapě.          | Rychlejší vizuální triáž bez zbytečného přeskakování mezi stránkami.               |
| **Rozklad měsíčních plateb**  | Pouze celková cena nebo holé nájemné; poplatky schované v textu popisu          | **Zillow & Redfin**: _Monthly Cost Breakdown_ — rozpad na jistinu + úrok, poplatky SVJ/HOA, pojištění/daně; vizuální podílový pruh a jasné oddělení odhadu od povinných nákladů.                       | Kupující i nájemce okamžitě vidí **reálné měsíční cashflow**.                      |
| **Ukládání a porovnávání**    | Prostý seznam záložek bez kontextu a bez srovnání parametrů vedle sebe          | **Airbnb** (_Wishlists_), **Zillow** (_Saved Homes_ se změnami ceny), **Redfin** (_Compare_), **Compass** (_Collections_ se štítky a sdíleným pracovním prostorem).                                    | Zkrácení rozhodovacího cyklu ze dnů na minuty přímo v aplikaci.                    |
| **Rychlé filtry (Chips)**     | Skryté za tlačítkem „Rozšířené filtry“ v dlouhém formuláři                      | **Airbnb**: horizontální pruh jednoklikových ikonových/pilulkových předvoleb. **Redfin/Zillow**: progresivní zužování a okamžitá aktualizace počtu výsledků bez reloadu.                               | Okamžité zúžení tisíců nabídek jedním kliknutím/palcem.                            |
| **Interaktivní kalkulačka**   | Statická tabulka nebo odkaz mimo web do banky                                   | **Zillow & Redfin**: kalkulačka přímo pod přehledem nemovitosti předvyplněná její cenou, přepínač scénářů akontace (např. 10 % vs. 20 %), citlivost splátky a vizuální rozpad.                         | Vyšší důvěra a kvalifikovanější poptávky na makléře.                               |
| **Čitelnost detailu nabídky** | Hlavička splývá s cenou, pod ní 20–30 řádků tabulky bez hierarchie              | **Compass**: _split-panel_ (galerie a data vlevo, sticky kontaktní lišta vpravo), důsledná typografická hierarchie dat vs. popisu. **Airbnb**: izolovaný cenový/akční box a seskupená fakta s ikonami. | Uživatel během 5 sekund přečte **Co · Kde · Za kolik · Jak velké · Co dělat dál**. |

### Klíčové postřehy z jednotlivých platforem

1. **Airbnb — Fotografie jako primární rozhraní a nulové vizuální tření:**
   - Karta má jednotnou geometrii, velkou fotografii s poměrem stran bez deformace a **přepínání fotek přímo v náhledu** (šipky při hoveru + tečky + dotykový swipe), takže uživatel neotevírá detail jen kvůli tomu, aby viděl kuchyň nebo koupelnu.
   - Rychlá filtrační lišta nad výsledky snižuje kognitivní zátěž: místo 15 dropdownů nabídne 5–8 nejčastějších vlastností jedním klepnutím.
   - Na detailu používá **sticky pravý panel** s jasně oddělenou cenovou kartou a rozpadem položek před odesláním akce (žádné skryté poplatky).

2. **Zillow — Psychologie měsíčního rozpočtu (_Monthly Cost Breakdown_):**
   - Kupující uvažují v **měsíční dostupnosti**, nikoli pouze v milionových částkách. Zillow u prodeje ihned pod cenou komunikuje odhadovanou měsíční splátku a v detailní kalkulačce rozpadá platbu na jednotlivé složky (P&I – jistina a úrok, daně, pojištění, HOA/správa) s možností porovnat vliv 5 %, 10 % a 20 % akontace.
   - Zásadní UX poučení: **zobrazit pouze jistinu a úrok bez vedlejších poplatků vyvolává nedůvěru**; vždy je nutné oddělit fixní povinné položky (u českých bytů nájem + zálohy na energie/služby z `fees_monthly`, u prodeje příspěvek do fondu oprav / poplatky SVJ) a u odhadů jasně uvést, že jde o orientační výpočet.

3. **Redfin — Datová transparentnost a rychlost triáže:**
   - Redfin kombinuje **cenovou historii** a **srovnatelné parametry** přímo v toku stránky, čímž eliminuje potřebu otevírat externí portály.
   - Progresivní filtry na mobilu a okamžitá synchronizace mezi seznamem a mapou (hover nad kartou zvýrazní cenový pin a naopak) zrychlují orientaci v lokalitě.
   - V kalkulačce používá **procentuální rozpad složek** (např. _79 % jistina a úrok · 14 % poplatky · 7 % pojištění_), takže uživatel chápe poměr nákladů na první pohled.

4. **Compass — Architektonická čistota a kurátorství (_Collections_):**
   - Compass drží přísně neutrální paletu, kde **jediným barevným prvkem jsou fotografie a akcentní akce** — to přesně odpovídá filozofii ReaPorta (`--gray-0..950` + jediná `--violet-600`).
   - _Compass Collections_ ukazuje, že ukládání nemovitostí není pasivní „záložka“, ale **pracovní plocha pro srovnání a rozhodování** (sdružování favoritů, sledování změn ceny/stavu, poznámka nebo sdílení s partnerem/makléřem).

---

## 2. UX & Motion vzory z `ui-knihovny-a-inspirace.md` bez „AI look“ přeplácanosti

Seznam v `ui-knihovny-a-inspirace.md` obsahuje desítky knihoven. Pro seriózní český realitní portál je klíčové pravidlo z jeho závěru: **„shadcn/Radix pro základ, jedna knihovna pro produktové ovládací prvky a 1–2 cílené animační prvky pro osobitost“**.

### Co převzít a čemu se důsledně vyhnout

| Zdroj ze seznamu                                | Konkrétní vzor pro ReaPorta                                                                                                                                                                                                              | Mapování na Design v2 (`tokens.css` / `globals.css`)                                                                                            | Čemu se vyhnout („AI-slop“ filtr)                                                                                                                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BentoGrids** (`bentogrids.com`)               | **Asymetrická Bento hlavička detailu** a KPI dlaždice: oddělené zóny pro název/adresu, izolovaný cenový box a pás 5 klíčových parametrů.                                                                                                 | `.bento-card` (`--bg-surface`, `--border-subtle`, `--shadow-1`), `.price-highlight-box` (`--violet-50 → --gray-0`, `--violet-200`).             | Tmavé „cyber“ Bento boxy, zářící neonové okraje, nejednotné poloměry rohů (vždy dodržet `vnější radius − padding = vnitřní radius`).                                                         |
| **Origin UI / coss ui** (`originui.com`)        | **Produktová přesnost ovládacích prvků**: `Input Group` (vstupy s prefixem/jednotkou `Kč`, `m²`, `%`), `Number Field` (kroková tlačítka `−`/`+` v kalkulačce), `Toggle Group` / `Segmented Control`, `Preview Card` pro rychlý náhled.   | Sjednocená výška prvků `44 px` (`md`), `rounded-md` (`12 px`), `input-focus-halo` (`--focus-halo`).                                             | Příliš malé dotykové cíle pod `40 px` na mobilu; odlišné výšky vstupů a tlačítek v jednom řádku `FilterBar`.                                                                                 |
| **Magic UI** (`magicui.design`)                 | **Pouze 2 prvky:** 1) `NumberTicker` (`≤ 700 ms`, `tnum`) pro živé statistiky na `/` a dynamický přepočet měsíční splátky; 2) čistá struktura `BentoGrid` bez efektových vrstev.                                                         | `Plus Jakarta Sans` + `Inter` s `.tnum` (`font-variant-numeric: tabular-nums`), `--dur-reveal` / `--ease-spring`.                               | **Zakázáno v ReaPorta:** `Meteors`, `NeonGradientCard`, `ShimmerButton`, `RainbowButton`, `AnimatedGradientText`, `Particles`, `OrbitingCircles` — vizuální šum, který působí nedůvěryhodně. |
| **Motion Primitives** (`motion-primitives.com`) | **Účelová fyzika rozhraní** nad již schváleným balíčkem `motion`: kluzné pozadí aktivního tabu/segmentu (`layoutId` „pill“), plynulé rozbalení detailů rozpočtu (`Disclosure`), jemný `MorphingPopover` u rychlých filtrů.               | Pouze `transform` a `opacity`, pružina sladěná s `--ease-spring` (`cubic-bezier(0.22, 1, 0.36, 1)`), respektování `prefers-reduced-motion`.     | Pomalé animace nad `450 ms`, 3D `Tilt` na kartách nemovitostí (deformuje fotky architektury), `Text Scramble` na nadpisech.                                                                  |
| **Transitions.dev** (`transitions.dev`)         | **Čistě CSS mikro-přechody s nulovým dopadem na JS bundle:** `Icon swap` (kopírovat → zkopírováno, srdce/porovnání), `Menu dropdown` (origin-aware scale+fade), `Panel reveal`, `Error state shake` při chybě validace, `Number pop-in`. | CSS tokeny `--dur-fast` (`120 ms`), `--dur-micro` (`150 ms`), `--dur-spring` (`280 ms`), `.press-scale`, `.reaporta-panel-enter`, `.heart-pop`. | Skriptované „AI generation wireframe“ efekty (`transitions-ui-generation`) — patří do AI chatů, ne na realitní portál.                                                                       |
| **Laws of UX** (`lawsofux.com`)                 | Viz podrobná aplikace 3 klíčových zákonů níže.                                                                                                                                                                                           | Zónování povrchů, tabulární číslice, rozčlenění parametrů.                                                                                      | Použití `Miller's Law` jako záminky ke skrytí důležitých technických parametrů (informace se jen **seskupují**, nemažou).                                                                    |

### Aplikace Laws of UX přímo na obrazovky ReaPorta

1. **Hick's Law (_Doba rozhodování roste s počtem a složitostí voleb_):**
   - **Výpis nabídek:** Místo toho, aby uživatel po příchodu na `/prodej/byty` musel otevírat `FilterDrawer` s 15 poli, dostane pod `FilterBar` lištu **5–7 nejčastějších předvoleb jedním kliknutím** (_Novostavba_, _S balkonem_, _Parkování_, _Po rekonstrukci_, _PENB A–C_).
   - **Karta nemovitosti (`ListingCard`):** Max. 3 viditelné štítky vybavení + souhrnný odznak `+N` na pevné výšce řádku `h-5.5` (již v kódu), max. 2 akční ikony v rohu fotky (_Porovnat_, _Oblíbené_).
2. **Von Restorff Effect (_Efekt izolace — odlišený prvek se zapamatuje a najde nejrychleji_):**
   - V současném `src/app/(public)/nemovitost/[slug]/page.tsx` jsou `h1` titulek i cena na stejném šedém pozadí stránky bez povrchového oddělení.
   - **Řešení:** Izolace ceny do připraveného `.price-highlight-box` (`--violet-50` → `--gray-0`, okraj `--violet-200`) uvnitř `.bento-card` hlavičky, výrazné odlišení štítku `Prodej` (`bg-gray-900 text-gray-0`) vs. `Pronájem` (`bg-violet-100 text-violet-800`) a jediný vizuálně dominantní primární CTA (`Odeslat zprávu` v `--violet-600`). Ostatní prvky zůstávají klidné neutrální, aby izolace fungovala.
3. **Miller's Law (_Pracovní paměť pojme ~7 ± 2 položek — nutnost „chunkingu“_):**
   - Na detailu nemovitosti je dnes 16+ parametrů v jedné ploché `<dl>` mřížce.
   - **Řešení:** Rozčlenění do **3 přehledných sémantických bloků po 5–6 položkách** (1. _Základní parametry a plochy_, 2. _Stav, budova a energie_, 3. _Právní stav a termíny_) + horní 5sloupcový pás klíčových faktů (`xl:grid-cols-5`). Stejný princip platí i pro porovnávací tabulku a formuláře.
4. **Doherty Threshold (_Odezva < 400 ms udržuje uživatele v toku_):**
   - Přepínání fotek na kartě, ukládání do oblíbených, přidání do porovnání, přepnutí rychlého chipu a posuvníky v kalkulačce musí reagovat okamžitě (`0–150 ms` optimisticky na klientu, bez čekání na roundtrip serveru).

---

## 3. Návrh 7 konkrétních interaktivních funkcí a mikro-UX vylepšení

Všechny návrhy jsou navrženy tak, aby šly **čistě postavit v Next.js 15 + TypeScript (`strict`)** nad existujícím schématem `src/db/schema.ts` (bez nutnosti zásahů do databázové struktury nebo s minimálním využitím URL `nuqs` a `localStorage`), v souladu s tokeny `src/styles/tokens.css` a rozpočty z `docs/ARCHITECTURE.md`.

---

### Návrh 1: Bento hlavička detailu s izolovaným cenovým boxem (`PriceHighlightBox`)

- **Inspirace & UX zákon:** **Compass** (split-panel hlavička + datová disciplína), **Airbnb** (transparentní cenový panel), **BentoGrids** + **Von Restorff Effect** (vizuální izolace ceny od názvu).
- **Současný stav v ReaPorta:** Třídy `.bento-card`, `.price-highlight-box`, `.icon-well` a `.section-accent-bar` jsou připravené v `src/app/globals.css`, ale v `src/app/(public)/nemovitost/[slug]/page.tsx` (řádky 355–402) zatím leží nadpis i cena přímo na `--bg-page`.
- **Navrhované řešení:**
  - Zabalit horní sekci detailu do `.bento-card` (`rounded-xl p-5 sm:p-6`).
  - Vlevo: sémanticky odlišený štítek transakce (`Prodej` = `bg-gray-900 text-gray-0`, `Pronájem` = `bg-violet-100 text-violet-800 border-violet-200`), PENB badge, `h1`, adresa s fialovým `MapPin` a kompaktní akční tlačítka (_Porovnat_, _Sdílet_, _Tisk_).
  - Vpravo: **`.price-highlight-box`** (`rounded-lg p-4`) s `type-eyebrow` popiskem (`KUPNÍ CENA` / `MĚSÍČNÍ NÁJEMNÉ`), hlavní částkou v `type-price-xl` (`tnum`), oddělenou jednotkou / `Kč za m²` a rychlým kontextovým řádkem:
    - u **prodeje**: _Orientační splátka od XX XXX Kč/měsíc_ (vypočtená výchozími parametry `20 %` akontace, `5 %` úrok, `30 let` z `src/lib/mortgage.ts`) s hladkým proklikem `#kalkulacka`;
    - u **pronájmu**: součet _Celkem měsíčně: nájem + zálohy (`feesMonthly`)_ + samostatně vyznačená vratná kauce (`deposit`).
  - Spodní pás Bento hlavičky: 5sloupcový pás klíčových faktů (`.icon-well`) oddělený tenkým vnitřním dělítkem (`border-t border-line-subtle`).
- **Napojení na DB a soubory:** 100 % nad existujícími sloupci `listings` (`offerType`, `price`, `priceUnit`, `pricePerM2`, `priceNegotiable`, `priceOnRequest`, `feesMonthly`, `deposit`). Úprava pouze v `src/app/(public)/nemovitost/[slug]/page.tsx` + `messages/cs.json`.
- **Bundle & A11y:** `+0 kB` klientského JS (čistá Server Component), kontrast `--gray-900` na `--violet-50` je `16,3 : 1` (vyhovuje WCAG AAA).

---

### Návrh 2: Rozšířená kalkulačka měsíčních nákladů s proporcionálním pruhem (`MonthlyCostBreakdown`)

- **Inspirace & UX zákon:** **Zillow & Redfin** (_Monthly Payment Breakdown_ + scénáře akontace + procentuální podíly), **Origin UI** (`Number Field` / `Slider` + `Segmented Control`), **Magic UI** (`NumberTicker` do `≤ 400 ms`).
- **Současný stav v ReaPorta:** `src/components/listing/MortgageCalculator.tsx` obsahuje pouze 4 prosté `<Input type="number">` bez posuvníků, bez vizuálního rozpadu složek a zobrazuje se jen u `offerType === "sale"`.
- **Navrhované řešení:**
  - **U prodeje:**
    - Nahradit statický formulář kombinací existujícího `Slider` (`src/components/ui/Slider.tsx`) a kompaktního číselného vstupu s jednotkou (`%`, `let`, `Kč`).
    - Přidat **rychlé předvolby akontace** (`10 %`, `20 %`, `30 %`) a **délky splácení** (`20`, `25`, `30 let`) pomocí `SegmentedControl` (kluzný indikátor).
    - Přidat volitelný vstup _Měsíční poplatky SVJ / fond oprav_ (předvyplněný z `listing.feesMonthly ?? 0`, pokud je k dispozici) — přesně podle zjištění ze Zillow/Redfin, že kupující potřebuje vidět celkový měsíční výdaj, ne jen holou splátku bance.
    - Vizuální **3segmentový proporcionální pruh** (`h-2.5 rounded-pill overflow-hidden`) v odstínech palety ReaPorta: **Jistina** (`--violet-600`), **Úrok v 1. roce** (`--violet-300`), **Poplatky SVJ / služby** (`--gray-300`), pod ním legenda s přesnými částkami a procenty (`tnum`).
  - **U pronájmu (`offerType === "rent"`):**
    - Kompaktní _Přehled měsíčních a vstupních nákladů_: 2segmentový pruh _Čistý nájem_ (`--violet-600`) vs. _Zálohy na energie a služby_ (`feesMonthly`, `--violet-200`) + oddělená karta _Při podpisu smlouvy (1. měsíc + kauce)_ s využitím `deposit`.
- **Napojení na DB:** `listings.price`, `listings.feesMonthly`, `listings.deposit`, `listings.offerType` + rozšíření čisté funkce v `src/lib/mortgage.ts`.
- **Bundle & A11y:** Klientský ostrůvek načtený pouze na detailu nemovitosti (`< 2 kB` vlastního kódu, 0 nových externích závislostí). Proporcionální pruh doplnit `aria-label` a textovou legendou (informace nikdy jen barvou).

---

### Návrh 3: Rychlá lišta předvoleb jedním kliknutím (`QuickFilterBar`)

- **Inspirace & UX zákon:** **Airbnb** (horizontální pruh kategorií/rychlých voleb nad výpisem), **Hick's Law** & **Doherty Threshold** (zkrácení cesty k nejčastějším filtrům bez otevírání `FilterDrawer`).
- **Současný stav v ReaPorta:** `DESIGN.md` kap. 6 komponentu `QuickFilterBar` zmiňuje, ale v `src/components/search/` zatím existuje jen `FilterBar` + `FilterDrawer`.
- **Navrhované řešení:**
  - Tenký horizontální pruh pod `FilterBar` (`glass-1` nebo jemný průhledný pás s `overflow-x-auto` na mobilu a plynulými okraji) se **6 předvolbami** s Lucide ikonou (`16 px`) a třídou `.press-scale`:
    1. _Novostavba_ (`stav=new_build`)
    2. _Po rekonstrukci_ (`stav=after_renovation`)
    3. _S balkonem / terasou_ (`vybaveni=balcony` / `terrace`)
    4. _Parkování / garáž_ (`vybaveni=parking` / `garage`)
    5. _Úsporné (PENB A–C)_ (`penb=A,B,C`)
    6. _K jednání_ (`priceNegotiable` — pokud chceme bez úpravy schématu vyhledávání, lze ponechat 5–6 filtrů přímo nad stávajícím `urlState` parserem `nuqs`).
  - Aktivní chip se plynule přepne do `bg-violet-100 border-violet-200 text-violet-800` a okamžitě aktualizuje jak mřížku výsledků (`/api/search`), tak mapové špendlíky (`/api/search/map`), protože oba sdílejí stejný `nuqs` stav a `buildSearchQuery`.
  - Součástí pruhu je nenápadné tlačítko `Vymazat vše` (objeví se jen při aktivním rychlém filtru).
- **Napojení na DB:** 100 % nad existujícími poli `listings.condition`, `listings.amenities` (GIN index), `listings.energyClass` a `src/lib/search/url-params.ts`.
- **Bundle & A11y:** Max. `~1,5 kB` klientského kódu; všechny chipy jako `<button aria-pressed={active}>` s min. výškou `36–40 px` a viditelným `:focus-visible`.

---

### Návrh 4: Karta nemovitosti v2 s mini-galerií, šipkami a rychlým porovnáním (`ListingCard v2`)

- **Inspirace & UX zákon:** **Airbnb** (procházení fotek přímo na kartě bez opuštění výpisu + šipky při hoveru + mobilní swipe), **Transitions.dev** (`Icon swap` + `Card` pružný zdvih), **Von Restorff Effect** (odlišení `Prodej` vs. `Pronájem`).
- **Současný stav v ReaPorta:** `src/components/listing/ListingCard.tsx` už má tečky galerie na desktopu (`md:flex`), ale chybí levá/pravá šipka pro klávesnici a myš, chybí dotykové gesto na mobilu, nepoužívá `.card-interactive` / `.heart-pop`, nezobrazuje jasný pilulkový typ transakce (`Prodej` vs. `Pronájem`) na smíšených stránkách a nemá tlačítko _Porovnat_.
- **Navrhované řešení:**
  - **Mini-galerie v poměru 16:10:** přidat na hoveru jemné kruhové šipky `←` / `→` (`glass-3`, `h-8 w-8`, viditelné na `:focus-within` i `:hover`) a lehkou podporu horizontálního `onTouchStart`/`onTouchEnd` swipu pro mobil (`390 px`), kde dnes tečky nejsou vidět. Načítání dalších fotek až při interakci (lazy preload sousední fotky).
  - **Odlišení transakce + stavové štítky:** Vlevo nahoře fotky zobrazit kompaktní pilulku typu transakce (kde je výpis smíšený nebo na `/`, `/historie`, `/ucet/oblibene`) podle `DESIGN.md`: `Prodej` (`bg-gray-900 text-gray-0`), `Pronájem` (`bg-violet-100 text-violet-800`) + případné `Nové` / `Zlevněno`.
  - **Akce vpravo nahoře:** Vedle `Heart` (s animací `.heart-pop` při uložení) přidat tlačítko _Porovnat_ (`Scale` ikona z Lucide, `aria-pressed`) se stavem vybráno v `--violet-600` (`text-on-accent`).
  - **Pružná odezva:** Aplikovat `.card-interactive` a `.press-scale` z `globals.css`; zachovat fixní jednořádkovou výšku pro cenu (`type-price` + `Kč/m²`) a vybavení (`h-5.5`), aby karty v řadě držely identickou výšku.
- **Napojení na DB:** Beze změny DB; data přicházejí ze stávajícího `ListingCardItem`.
- **Bundle & A11y:** Šipky mají `aria-label` (_Předchozí fotka_, _Další fotka_) a jsou přístupné klávesnicí (`Tab` + `Enter`). Respektuje `prefers-reduced-motion`.

---

### Návrh 5: Plovoucí lišta a srovnávač až 4 nemovitostí (`CompareBar` + `/porovnani`)

- **Inspirace & UX zákon:** **Redfin** (_Compare Homes_ vedle sebe), **Compass** (strukturované vyhodnocení parametrů), **DESIGN.md kap. 6** (`CompareBar`), **Miller's Law** (srovnání max. 4 objektů v přehledných řádcích).
- **Současný stav v ReaPorta:** Plovoucí srovnávač zatím neexistuje (uživatel musí přepínat mezi kartami prohlížeče), přestože animace `.reaporta-float-bar-enter` je už připravena v `globals.css`.
- **Navrhované řešení:**
  - **Klientský stav (`src/lib/compare.ts`):** obdobný osvědčenému modulu `src/lib/browsing-history.ts` — uložení max. `4` `listingId` v `localStorage` (`reaporta:compare:v1`) s mezipanelovou synchronizací (`StorageEvent`) a toastem při pokusu o přidání 5. položky.
  - **Plovoucí `CompareBar`:** ukotvený dole uprostřed (`glass-3`, `.reaporta-float-bar-enter`), zobrazuje 1–4 miniaturní náhledy (`32×32 px`) s křížkem odebrání, počítadlo `Vybráno X ze 4` a primární tlačítko _Porovnat (X)_ (`--accent`) vedoucí na `/porovnani?ids=...`. Na mobilu (`390 px`) kompaktní jednořádková pilulka.
  - **Stránka `/porovnani` (Server Component + sdílitelná URL):**
    - Načte inzeráty přes stávající DB dotaz (`inArray(listings.id, ids)` s filtrem `status = 'active'`).
    - Sloupcové srovnání: fotka + název + lokalita + tlačítko kontaktovat, **Cena** (`tnum`), **Cena za m²**, **Měsíční poplatky**, **Odhad splátky**, **Užitná plocha**, **Plocha pozemku**, **Dispozice**, **Podlaží**, **Stav**, **PENB** a **Vybavení** (fajfky/křížky).
    - **Automatické zvýraznění vítězných hodnot** (nejnižší cena / nejnižší `Kč/m²` / největší plocha / nejlepší PENB) jemným štítkem v `--success-bg text-success` (s ikonou, nejen barvou).
    - Přepínač _Skrýt shodné parametry_ (Redfin/e-commerce vzor, který okamžitě ukáže jen rozdíly).
- **Napojení na DB:** Nová query funkce v `src/db/queries/listings.ts` (`getListingsByIds`) nad tabulkami `listings` a `listing_images`. Žádná DB migrace.
- **Bundle & A11y:** `CompareProvider` lehký (`< 1,5 kB` gzip) nebo lazy načítaná lišta až při `items.length > 0`, takže neovlivní rozpočet úvodní stránky `/`. Srovnávací tabulka se sticky prvním sloupcem a sémantickým `<th scope="row">`.

---

### Návrh 6: Chunkované parametry (Miller's Law) a vizuální cenová osa (`PriceHistoryTimeline`)

- **Inspirace & UX zákon:** **Redfin** (cenová historie a srozumitelný přehled faktů), **Compass** (datová přehlednost), **Miller's Law** (seskupení do bloků po 5–7 položkách) a **DESIGN.md** (`.section-accent-bar`, jemné pruhování `--bg-subtle`).
- **Současný stav v ReaPorta:** Tabulka parametrů na detailu (řádky 444–465) vykresluje všech 15–17 párů v jednom dlouhém seznamu a `listing.priceHistory` (řádky 488–505) je jen prostý dvousloupcový seznam `datum — cena`.
- **Navrhované řešení:**
  - **Seskupení parametrů do 2–3 Bento karet/bloků** s nadpisem označeným `.section-accent-bar`:
    1. _Prostor a dispozice_ (Typ nabídky, Kategorie, Podtyp, Dispozice, Užitná plocha, Zastavěná plocha, Pozemek — max. 6 položek)
    2. _Budova a technický stav_ (Typ stavby, Stav objektu, Patro, Rok výstavby, Rok rekonstrukce, Energetická třída PENB — max. 6 položek)
    3. _Vlastnictví a dostupnost_ (Vlastnictví, Vybavenost, Volné od, Zveřejněno — max. 4 položky)
    - Řádky s jemným střídáním podkladu (`even:bg-subtle`, `hover:bg-hover` s plynulým přechodem `--dur-fast`).
  - **Vizuální osa historie ceny (`PriceHistoryTimeline`):**
    - Nad stávající tabulkou `listing_price_history` vykreslit vertikální časovou osu s uzly (aktuální cena zvýrazněna `--violet-600`, předchozí v `--gray-300`), s výpočtem **rozdílu v Kč a procentech** (např. `−310 000 Kč (−4,9 %)` v `--success-bg text-success` při zlevnění, nebo neutrálně při zvýšení).
    - Pokud je poslední změna ceny poklesem za posledních 30 dní, automaticky se propíše badge `Zlevněno` na kartu i do hlavičky detailu.
- **Napojení na DB:** Tabulka `listing_price_history` (`price`, `changed_at`) a `listings` (`isReduced` odvozené v query). Není nutná žádná změna schématu.
- **Bundle & A11y:** Čistá Server Component (`+0 kB` klientského JS). Procentuální změna vždy se znaménkem a ikonou (`TrendingDown` / `TrendingUp`), ne pouze barvou.

---

### Návrh 7: Pracovní prostor uložených nabídek a jednoklikového hlídače (`SavedWorkspace`)

- **Inspirace & UX zákon:** **Compass Collections** (kurátorovaný přehled vybraných nabídek se změnami cen a rychlými akcemi), **Zillow Saved Homes & Saved Searches** (hlídání cenových změn a okamžité upozornění).
- **Současný stav v ReaPorta:** Stránky `/ucet/oblibene` a `/ucet/hledani` i DB tabulky `favorites`, `saved_searches` a `listing_price_history` již existují, ale fungují izolovaně bez propojení na porovnání a bez rychlé filtrace v oblíbených.
- **Navrhované řešení:**
  - **Vylepšení `/ucet/oblibene`:**
    - Nad mřížkou přidat `SegmentedControl` pro rychlé třídění uložených nabídek: _Vše (N)_ · _Prodej_ · _Pronájem_ · _Se změnou ceny_.
    - Tlačítko **„Porovnat vybrané (až 4)“**, které jedním kliknutím předá uložené nabídky do `/porovnani` (případně umožní zaškrtnout 2–4 konkrétní karty a srovnat je bez hledání v hlavním katalogu).
    - U každé karty zřetelný kontextový proužek: kdy byla uložena, zda od uložení **klesla cena** (porovnáním `favorites.created_at` s `listing_price_history.changed_at`), nebo zda se změnil `listings.status` (např. `sold` / `paused`).
  - **Rychlé uložení hledání ve `FilterBar`:**
    - Při kliknutí na _Uložit hledání_ zobrazit v kompaktním popoveru (`.reaporta-panel-enter`) automaticky předvyplněný název dotazu, aktuální počet odpovídajících nabídek (např. _„32 nabídek odpovídá vašemu filtru“_) a jednoklikové přepínání frekvence (`Okamžitě` / `Denně` / `Týdně`) pomocí `SegmentedControl` namísto nutnosti otevírat složitý formulář.
- **Napojení na DB:** Využívá beze zbytku existující tabulky `favorites` (`user_id`, `listing_id`, `created_at`), `listing_price_history`, `saved_searches` (`params`, `frequency`) a `listings`.
- **Bundle & A11y:** Změny jsou omezeny na `/ucet/oblibene` a existující modal/popover ve `FilterBar`, takže úvodní stránka `/` nepřibere ani bajt JS.

---

## 4. Uživatelské flow (Mermaid diagramy)

### Flow 1: Vyhledání, rychlé zúžení a porovnání nabídek (_Discovery → Compare → Action_)

```mermaid
flowchart LR
    A["Úvodní stránka nebo Výpis"] --> B["FilterBar + QuickFilterBar (1klikové chipy)"]
    B --> C{"Synchronizovaný Split-View"}
    C -->|"Seznam"| D["ListingCard v2 (mini-galerie, šipky, swipe)"]
    C -->|"Mapa"| E["PricePin / ClusterPin (hover sync)"]
    D --> F["Srdce (.heart-pop) -> Uloženo v /ucet/oblibene"]
    D --> G["Tlačítko Porovnat -> Plovoucí CompareBar (glass-3)"]
    E -->|"Klik na pin"| D
    G -->|"1 až 4 nabídky"| H["Stránka /porovnani (zvýraznění nejvýhodnějších hodnot)"]
    H --> I["Detail vybrané nemovitosti (/nemovitost/slug)"]
    D -->|"Klik na kartu"| I
    I --> J["ContactCard (odhalení telefonu / poptávka)"]
```

### Flow 2: Rozhodování na detailu nabídky (_Bento Hlavička → Finanční jistota → Konverze_)

```mermaid
flowchart TD
    A["Vstup na /nemovitost/slug"] --> B["5fotková mozaika + Lightbox"]
    B --> C["Bento hlavička (.bento-card)"]
    C --> C1["Vlevo: Štítek Prodej/Pronájem + h1 + Adresa + Akce"]
    C --> C2["Vpravo: Izolovaný PriceHighlightBox (Von Restorff)"]
    C2 -->|"Prodej"| D1["Cena + Kč/m² + odhad splátky -> kotva #kalkulacka"]
    C2 -->|"Pronájem"| D2["Nájem + zálohy (feesMonthly) = Celkem/měs. + kauce"]
    C --> E["5sloupcový pás klíčových faktů (.icon-well)"]
    E --> F["Chunkované parametry (3 bloky po 4 až 6 položkách - Miller's Law)"]
    F --> G["PriceHistoryTimeline (rozdíl v Kč a %)"]
    G --> H["MonthlyCostCalculator (posuvníky + proporční pruh složek)"]
    H --> I{"Rozhodnutí uživatele"}
    I -->|"Chce prohlídku"| J["Sticky ContactCard (Odeslat zprávu / Zobrazit telefon)"]
    I -->|"Porovnává více možností"| K["Přidat do CompareBar nebo Oblíbených"]
```

---

## 5. Prioritizační matice implementace a technická omezení

Doporučené pořadí implementace s ohledem na poměr **uživatelský dopad / implementační náročnost** a přísné dodržení rozpočtů z `docs/ARCHITECTURE.md` a `DESIGN.md`:

| Pořadí | Funkce / Vylepšení                                                         | UX dopad                                        | Náročnost                                 | Cílové soubory (budoucí etapa)                                                                                                     | Dopad na JS budget a DB                                  |
| ------ | -------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **1**  | **Bento hlavička detailu + `PriceHighlightBox`**                           | Vysoký (okamžitá hierarchie na detailu)         | Nízká (CSS třídy už jsou v `globals.css`) | `src/app/(public)/nemovitost/[slug]/page.tsx`, `messages/cs.json`                                                                  | `+0 kB` JS (SSR), 0 změn DB                              |
| **2**  | **Chunkované parametry + `PriceHistoryTimeline`**                          | Střední–Vysoký (čitelnost a důvěryhodnost)      | Nízká                                     | `src/app/(public)/nemovitost/[slug]/page.tsx`, `src/db/queries/listings.ts`                                                        | `+0 kB` JS (SSR), využívá `listing_price_history`        |
| **3**  | **Karta nemovitosti v2 (šipky, swipe, `.heart-pop`, transakce, Porovnat)** | Vysoký (nejčastěji používaný prvek portálu)     | Střední                                   | `src/components/listing/ListingCard.tsx`                                                                                           | `< 1 kB` navíc, 0 změn DB                                |
| **4**  | **Plovoucí `CompareBar` + stránka `/porovnani`**                           | Vysoký (řeší multi-tab únavu kupujících)        | Střední                                   | `src/components/listing/CompareBar.tsx`, `src/lib/compare.ts`, `src/app/(public)/porovnani/page.tsx`, `src/db/queries/listings.ts` | `~1,5 kB` (lazy jen při výběru), 0 změn DB               |
| **5**  | **`QuickFilterBar` (1klikové chipy)**                                      | Vysoký (rychlejší zúžení výpisu)                | Nízká–Střední                             | `src/components/search/QuickFilterBar.tsx`, `src/components/search/SearchPageClient.tsx`                                           | `~1,2 kB` jen na výpisu, existující `nuqs` URL parametry |
| **6**  | **Rozšířená `MonthlyCostCalculator` (posuvníky + poměrový pruh)**          | Vysoký (Zillow/Redfin standard pro rozhodování) | Střední                                   | `src/components/listing/MortgageCalculator.tsx`, `src/lib/mortgage.ts`                                                             | `~1,5 kB` jen na detailu, 0 změn DB                      |
| **7**  | **`SavedWorkspace` (`/ucet/oblibene` + rychlé uložení hledání)**           | Střední (retence a návratnost uživatelů)        | Střední                                   | `src/app/ucet/oblibene/page.tsx`, `src/components/search/FilterBar.tsx`                                                            | Minimální, využívá `favorites` a `saved_searches`        |

### Závazné technické mantinely pro implementaci

1. **Tokenová disciplína:** Veškeré nové komponenty musí projít `pnpm check:tokens` (žádné pevné hex barvy ani pixelové konstanty mimo `src/styles/tokens.css`).
2. **Rozpočty výkonu:** `CompareBar` a `QuickFilterBar` nesmějí být součástí sdíleného root layoutu tak, aby zvýšily First Load JS na `/` nad `180 kB` (aktuálně `174 kB`). Dynamické efekty nad `motion` (pokud se použijí pro kluzné indikátory) zapouzdřit do malých klientských komponent mimo `/`.
3. **Přístupnost (WCAG 2.2 AA):** Všechny mikroanimace respektují `prefers-reduced-motion: reduce`; šipky galerie na kartě, `CompareBar` i proporcionální pruh kalkulačky jsou plně ovladatelné klávesnicí a ověřené přes `@axe-core/playwright` ve 4 šířkách (`390`, `768`, `1280`, `1536` px).
4. **Bezpečnost a validace:** Sdílená URL `/porovnani?ids=...` validuje UUID vstupy Zod schématem a vždy filtruje pouze `status = 'active'`, aby nedošlo k úniku neveřejných konceptů (`draft`/`pending`/`rejected`).
