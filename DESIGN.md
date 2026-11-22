# Design System

## 1. Visual Theme & Atmosphere

OurTrips is a private collaborative travel atlas and journal built around a **Warm Paper & Editorial Cartography** aesthetic. Both the Web client and the native iOS 26 client treat travel photos, routes, and memories as the primary visual anchor while keeping chrome calm, tactile, and understated.

- **Warm paper canvas**: Off-white paper backgrounds (`#fdfdfc`) and warm stone borders (`#e9e9e7`) in light mode; deep charcoal ink (`#111110`) and subtle slate borders (`#2a2a28`) in dark mode.
- **High-contrast ink primary actions**: Primary buttons, active mode pills, and selected chips invert foreground and background (`var(--color-tx)` background with `var(--color-bg)` text) instead of relying on saturated neon brand colors.
- **Translucent floating chrome**: Map toolbars, space switchers, and bottom controls float over the full-bleed map canvas using translucent glass (`--color-glass` on Web, native `.glassEffect()` Liquid Glass on iOS 26).

## 2. Color Palette & Roles

All Web color tokens live in `src/client/styles/tokens.css` and are verified against the tables below by `scripts/check-token-consistency.mjs`. Native iOS tokens mirror this palette in `ios/OurTrips/Core/Theme/Theme.swift` (`OTTheme`).

### Light Theme (`:root`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--color-bg` | `#fdfdfc` | Primary page & drawer canvas background |
| `--color-surface` | `#ffffff` | Elevated cards, modals, and floating sheets |
| `--color-border` | `#e9e9e7` | Hairline borders, dividers, and calendar grid lines |
| `--color-inline` | `#f7f7f5` | Recessed pills, code/badge fills, and secondary surfaces |
| `--color-hover` | `#f2f1ef` | Interactive hover states and chat moment bubble fill |
| `--color-tx` | `#21201c` | Primary ink text and inverted primary button fill |
| `--color-tx-2` | `#63635e` | Secondary metadata, dates, and subtitles |
| `--color-tx-3` | `#83827a` | Muted placeholders, unit labels, and disabled icons |
| `--color-glass` | `color-mix(in srgb, var(--color-bg) 84%, transparent)` | Translucent floating map bar fill |
| `--color-glass-border` | `color-mix(in srgb, var(--color-border) 86%, transparent)` | Translucent floating map bar border |
| `--color-danger` | `#dc2626` | Destructive actions, errors, and "avoid" food verdict |
| `--color-good` | `#15803d` | Positive status and "signature" food verdict |
| `--color-warn` | `#d97706` | Caution notices and "daily" food verdict |

### Dark Theme (`:root[data-scheme="dark"]`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--color-bg` | `#111110` | Primary dark page & drawer canvas background |
| `--color-surface` | `#181817` | Elevated dark cards, modals, and floating sheets |
| `--color-border` | `#2a2a28` | Dark hairline borders and grid dividers |
| `--color-inline` | `#1b1b19` | Recessed dark pills and secondary fills |
| `--color-hover` | `#222220` | Dark interactive hover states and chat bubble fill |
| `--color-tx` | `#eeeeec` | Primary light ink text and inverted button fill |
| `--color-tx-2` | `#b5b3ad` | Secondary dark-mode metadata and subtitles |
| `--color-tx-3` | `#85837c` | Muted dark-mode labels and icons |
| `--color-glass` | `color-mix(in srgb, #141413 84%, transparent)` | Dark translucent floating map bar fill |
| `--color-glass-border` | `color-mix(in srgb, #2f2f2c 88%, transparent)` | Dark translucent floating map bar border |

## 3. Typography Rules

- **Sans-serif (`--font-sans`)**: Primary UI, prose, and navigation stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans SC", "PingFang SC", sans-serif`).
- **Editorial Serif (`--font-serif`)**: Reserved for ceremonial review sections such as the annual restaurant food menu (`"Songti SC", "STSong", "Noto Serif CJK SC", Georgia, serif`).
- **Monospace & Tabular Numerals (`--font-mono`)**: Used for dates (`2026-04-10`), coordinates, distances, currency totals, and time badges. Always apply `font-variant-numeric: tabular-nums` to numeric counters and statistics.

## 4. Component Stylings

- **Floating Top Bar & Pills (`.glass-pill`, `.topbar`)**: Capsule-shaped (`border-radius: 9999px`) controls floating above the map with `backdrop-filter: blur(18px)` and `1px solid var(--color-glass-border)`.
- **Trip Chat Stream (`.trip-chat`, `.chat-bubble`)**: Conversation-style timeline inside trip drawers where photo/text moments appear as right-aligned filled bubbles (`--color-hover`) and expense bills appear as left-aligned outlined bubbles (`1px solid var(--color-border)`).
- **Photo Map Pins (`.map-pin`)**: 44×44px white-framed rounded-square photo thumbnails (`border-radius: 11px`) with a year-colored indicator dot and count badge.
- **Annual Review Cutout & Mosaic (`.year-hero`, `.year-mosaic`, `.year-menu`)**: Photo-masked giant year numerals, a 365-day activity grid with continuous trip bands, and a double-bordered editorial dining menu with circular dish plates.

## 5. Layout Principles

- **Full-Bleed Map Stage**: On the Map view, the canvas occupies `100vw × 100dvh`. All navigation and utility controls float within safe-area insets (`--topbar-top`, `--app-content-top`).
- **Responsive Drawers**: Place, trip, and calendar day drawers slide over from the right on desktop (`--drawer-width: 26.5rem`) and adapt into bottom sheets or full-width views on mobile (`max-width: 48rem`).
- **No Overlapping Chrome**: Secondary views (`CalendarView`, `ReviewView`) reserve `padding-top: var(--app-content-top)` so content never collides with the fixed top navigation bar.

## 6. Depth & Elevation

- **Three-tier shadow scale**:
  - `--shadow-sm`: Subtle pill elevation (`0 1px 2px rgba(0, 0, 0, 0.04)`).
  - `--shadow-md`: Cards, notices, and auth containers (`0 8px 28px rgba(0, 0, 0, 0.08)`).
  - `--shadow-lg`: Slide-over drawers, dropdown menus, and modal dialogs (`0 20px 48px rgba(0, 0, 0, 0.14)`).
- **1px Hairline Structure**: Prefer `1px solid var(--color-border)` over heavy drop shadows for internal content separation.

## 7. Do's and Don'ts

- **Do** use semantic CSS custom properties from `src/client/styles/tokens.css` (and `OTTheme` on iOS) for all colors and surfaces.
- **Do** keep multi-currency amounts separate by currency code (`CNY`/`RMB` merged, `JPY`/`USD`/`EUR` listed independently); never sum different currencies together.
- **Do** preserve original cross-timezone `dateKey` (`YYYY-MM-DD`) values when displaying or editing travel moments.
- **Don't** introduce raw hex colors or duplicate `:root` theme blocks in component CSS files.
- **Don't** add unrequested decorative chrome, gradients, or marketing banners that compete with user photography.

## 8. Responsive & Multi-Platform Behavior

- **Web Breakpoints**:
  - `< 56rem` (`896px`): Top navigation stacks mode switcher onto a second row; calendar switches from the 7-column month grid to the sticky date-rail agenda feed.
  - `< 48rem` (`768px`): Map side drawers convert to bottom sheets; map bottom-left/right controls hide automatically while a drawer is open.
- **iOS 26 Native Parity (`ios/OurTrips/`)**:
  - Uses native `TabView` (Map, Trips, Calendar, Review) with iOS 26 Liquid Glass (`GlassEffectContainer`, `.glassEffect()`).
  - Supports both Mapbox Maps iOS v11 3D globe/terrain and the built-in offline `VectorFootprintMapView` fallback.

## 9. Agent Prompt Guide

- When updating colors or theme variables, edit `src/client/styles/tokens.css` and `DESIGN.md` together and run `pnpm check:tokens`.
- When adding or modifying Web views, verify API contracts and multi-currency/route logic with `pnpm test`.
- When modifying iOS views, use `OTTheme` tokens in `ios/OurTrips/Core/Theme/Theme.swift` and preserve accessibility identifiers tested in `ios/OurTripsUITests/OurTripsUITests.swift`.
