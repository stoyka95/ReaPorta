# Průzkum českých a evropských realitních portálů (R1)

> **Zkoumané portály:** Sreality.cz, Bezrealitky.cz, UlovDomov.cz, Idealista, ImmoScout24, Rightmove  
> **Vizuální schémata v této složce:** `cz-eu-ux-patterns.svg`, `cz-eu-top3-wireframes.svg`

---

## 1. Srovnání klíčových funkcí na CZ/EU trhu

| Portál                    | Nejsilnější produktové a UX prvky                                                                                         | Co si vzít pro ReaPorta                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Sreality.cz**           | Hustý přehled parametrů, rychlé štítky vybavení, cena za m², tisk přehledového listu nabídky.                             | Jednoklikové rychlé filtry nad výsledky, tisknutelná karta nabídky (`@media print`), jasná cena za m².                           |
| **Bezrealitky.cz**        | Transparentní **celkové měsíční náklady** u pronájmu (nájemné + poplatky + kauce bez skrytých položek), ověřené profily.  | Automatický výpočet řádku _Celkem měsíčně vč. poplatků_ přímo v cenovém Bento boxu na detailu pronájmu.                          |
| **UlovDomov.cz**          | Moderní kartový UI, rychlé procházení fotek přímo ve výpisu bez otevírání detailu, cenová mapa.                           | Šipky `← / →` a tečky galerie přímo na `ListingCard` při najetí myší.                                                            |
| **ImmoScout24**           | **Porovnávání nemovitostí vedle sebe** (_Vergleichsliste_), okamžitý odhad měsíční splátky hypotéky hned pod kupní cenou. | Plovoucí lišta `CompareBar` + srovnávací tabulka `/porovnani` až pro 4 nemovitosti se zvýrazněním nejlepší ceny a plochy.        |
| **Idealista / Rightmove** | Silné vizuální oddělení ceny od titulku, seskupené technické parametry (budova vs. jednotka), rychlé sdílení odkazu.      | Bento hlavička detailu s tónovaným `price-highlight-box`, rozdělení parametrů do 2 logických karet, kopírování odkazu s toastem. |

---

## 2. Top 3 doporučené funkce k okamžité implementaci

1. **Porovnání nemovitostí (`/porovnani` + plovoucí `CompareBar`):** Umožní zájemci označit 2–4 nabídky přímo ve výpisu nebo na detailu a porovnat cenu, Kč/m², plochu, dispozici, patro, stav, PENB i vybavení v přehledné tabulce se zvýrazněním nejvýhodnějších hodnot.
2. **Rychlé předvolby filtrů (`QuickFilterBar`) + Rychlé listování fotkami na kartě:** Horizontální pruh jednoklikových chipů (_Novostavba_, _Po rekonstrukci_, _S balkonem_, _Parkování_, _Úsporné PENB A–C_) napojený přímo na URL stav (`nuqs`) a šipky fotek na `ListingCard`.
3. **Transparentní cenový Bento panel (`PriceHighlightBox`) + Sdílení & Tisk:** U nájmu automaticky sečte nájemné + měsíční poplatky, u prodeje ukáže Kč/m² a orientační měsíční splátku hypotéky s proklikem na interaktivní kalkulačku.
