# Lunova — Shopify Theme

Ein eigenständiges, hochwertiges **Shopify Online Store 2.0**-Theme für die Premium-Wellness-/Beauty-Tech-Marke **Lunova** (Rotlicht, Anti-Aging, Regeneration, Home-Spa).

Struktur und Conversion-Aufbau sind an etablierte Premium-Shops angelehnt, die Umsetzung, das Branding, alle Texte, Farben, Icons und Komponenten sind jedoch vollständig eigenständig für Lunova entwickelt. Keine fremden Texte, Bilder, Logos, Produktnamen oder Bewertungen wurden übernommen.

## Markenidentität

- **Farbwelt:** Off-White/Cream (`#FAF6F0`), Soft Black (`#2A2520`), Sand (`#F1E9DD`), warmes Koralle als Rotlicht-Akzent (`#CE805B`), Champagne/Rosé (`#F4E2D6`).
- **Typografie:** Elegante Serif-Headlines (Cormorant Garamond) + klare Sans für Fließtext (Assistant). Beides im Theme-Editor änderbar.
- **Look:** Viel Weißraum, weiche Schatten, runde Cards, sanfte Reveal-Animationen, sehr starke mobile Darstellung. Kein Sales-/Dropshipping-Look.

Alle Farben, Schriften, Radien, Abstände und Animationen sind unter **Theme-Editor → Theme-Einstellungen** steuerbar.

## Aufbau

```
assets/        base.css (Design-System), global.js (Cart-Drawer, Menü, Slider, Varianten …)
layout/        theme.liquid, password.liquid
sections/      Homepage-, Produkt-, Kollektions-, Cart-, Blog-, Such-Sections u. a.
snippets/      icon, product-card, cart-drawer, css-variables, social/payment-icons …
templates/     index, product, collection, cart, blog, article, page, search, 404, password …
config/        settings_schema.json, settings_data.json
locales/       de.default.json, en.json
```

### Homepage-Sections (in Reihenfolge, alle einzeln aktivierbar/sortierbar)
Hero · Marken-Intro · Anwendungsbereiche (6) · Produktkategorien · Bestseller-Slider · Technologie · Warum Lunova (Vergleich) · Tagesroutine · Bewertungen · Vertrauen/Qualität · Presse (optional, standardmäßig aus) · Vorher/Nachher · Blog/Wissen · FAQ · Newsletter.

## Wichtig: Platzhalter & rechtssichere Texte

Damit **keine falschen Fakten** fest verdrahtet sind, arbeitet das Theme bewusst mit editierbaren Platzhaltern:

- **Keine** Info-Leiste oben mit erfundenem Versand-/Garantie-/Rabatttext (Announcement-Bar ist standardmäßig **deaktiviert**).
- Trust-Punkte, Bewertungen, Bewertungszahlen, Presse-Logos, Garantie-, Versand- und Rückgabe-Angaben sind **Platzhalter** und im Theme-Editor editierbar.
- Texte nutzen sichere Wellness-Formulierungen („kann unterstützen“, „als Teil deiner Routine“, „für dein Wohlbefinden“) — **keine** medizinischen Heilversprechen.
- Im Footer ist ein rechtlich vorsichtiger Disclaimer hinterlegt (editierbar).

> Ersetze Platzhalter-Reviews/-Logos/-Zahlen nur durch **echte, belegbare** Inhalte.

## Einrichtung

1. **Theme hochladen:** Ordnerinhalt als ZIP packen und unter *Onlineshop → Themes → Hochladen* importieren (oder per Shopify CLI `shopify theme push`).
2. **Logo & Farben:** Theme-Editor → *Logo & Branding* / *Farben* / *Typografie*.
3. **Navigation:** Header- und Footer-Menüs sind direkt im jeweiligen Section-Block als „Bezeichnung | /url“ editierbar (bereits mit der Lunova-Struktur vorbefüllt).
4. **Kollektionen anlegen** (Handles passend zu den Default-Links): `rotlicht-masken`, `rotlicht-panels`, `glow-tools`, `recovery-wellness`, `zubehoer`, `bestseller`.
5. **Seiten anlegen:** `hautbild-glow`, `anti-aging-routine`, `regeneration`, `entspannung`, `schlaf-erholung`, `wohlbefinden`, `home-spa`, `rotlicht-grundlagen`, `anwendung`, `technologie`, `sicherheit`, `mission`, `bewertungen`, `faq`, `kontakt`, `versand`, `rueckgabe`, `sendungsverfolgung`, `impressum`.
   - Für die Kontaktseite das Template **page.contact** wählen (enthält das Kontaktformular).
6. **Blog** „journal“ anlegen; die Blog-Section zeigt dann automatisch echte Artikel statt Platzhalter.
7. **Rechtliches:** Shop-Policies (Datenschutz/AGB/Widerruf) unter *Einstellungen → Richtlinien* füllen; Impressum als Seite.
8. **Produkte:** Sobald echte Produkte/Kollektionen existieren, im Bestseller-Slider eine Kollektion auswählen — die Platzhalterkarten werden dann durch echte Produkte ersetzt.

## Technik

- Online Store 2.0, JSON-Templates, modulare Sections mit Blocks & Presets.
- Vanilla JS ohne externe Libraries: AJAX-Cart-Drawer, Mega-Menü, Slide-out-Mobilmenü, Such-Modal, Produkt-Varianten + Galerie, Vorher/Nachher-Slider, Reveal-on-Scroll.
- Responsive Images (`image_tag`, lazy loading), Accessibility (Focus-States, ARIA, Skip-Link), saubere H1/H2/H3-Hierarchie.
- Produkt-Sterne über Metafelder `reviews.rating` / `reviews.rating_count`, Kurz-Benefit über `custom.benefit`.
