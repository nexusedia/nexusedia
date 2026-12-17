# Nexusedia Brand and Design Specification

Tagline: **All Your Files. All Your Tools. One Place.**

This is the master brand, design, responsive, and live-status
specification. Every future prompt follows it. Rules: no AI APIs, cloud
AI, generative AI, or AI SDKs; no paid services or API keys; free and
open source only; no fake features, results, or status.

## A. Logo and brand

- Original hand-written SVG geometric **N**: two upright pillars (files
  and tools) joined by one diagonal bridge (the nexus), with a centre
  node. Clean geometry, readable at 16px. Not a gear, cloud, or document
  icon, and not a stock logo.
- Files: `public/logo/nexusedia-icon.svg` (standalone icon),
  `public/logo/nexusedia-logo-light.svg` (light backgrounds),
  `public/logo/nexusedia-logo-dark.svg` (dark backgrounds),
  `public/logo/nexusedia-wordmark.svg` (lockup with tagline),
  `public/favicon.svg`, `public/og-image.svg` (1200x630 share source).
- Favicon PNG sizes 16, 32, 180, 512 and the share PNG are exported from
  the SVG sources on Windows with Inkscape (free, GPL — a desktop tool,
  not shipped in the website): open the SVG, File > Export PNG, set the
  width, export. Many platforms do not read SVG share images, so the
  exported `public/og-image.png` is what Open Graph tags point to.
- Web manifest `public/site.webmanifest`; theme-color `#F8FAFC` for
  light and `#0B1220` for dark, set with media queries in the head.
- Clear space: one logo pillar height on all sides. Minimum size: icon
  16px, full logo 96px wide, wordmark lockup 160px wide; below that, icon
  only. Do not stretch, rotate, recolor, add shadows or outlines, use the
  light version on dark, or place over busy photos.

## B. Design system

### Palette and contrast (WCAG AA, normal text 4.5:1)

| Token | HEX | Pair | Ratio |
| --- | --- | --- | --- |
| Primary | `#1D4ED8` | White on Primary | 6.70:1 |
| Primary hover | `#2563EB` | White on Primary hover | 5.17:1 |
| Secondary | `#0F766E` | White on Secondary | 5.47:1 |
| Accent | `#B45309` | White on Accent | 5.02:1 |
| Ink | `#0F172A` | Ink on White | 17.85:1 |
| Slate | `#475569` | Slate on White | 7.58:1 |
| Muted | `#64748B` | Muted on White | 4.76:1 |
| Light surface | `#FFFFFF` | — | — |
| Light background | `#F8FAFC` | Ink on Light background | 17.06:1 |
| Dark background | `#0B1220` | Dark text on Dark background | 15.19:1 |
| Dark surface | `#111C2E` | Dark text on Dark surface | 13.86:1 |
| Dark text | `#E2E8F0` | — | — |
| Dark muted | `#94A3B8` | Dark muted on Dark background | 7.30:1 |
| Success | `#15803D` | White on Success | 5.02:1 |
| Warning | `#B45309` | White on Warning | 5.02:1 |
| Error | `#B91C1C` | White on Error | 6.47:1 |

### Typography

Self-hosted via @fontsource npm packages, SIL Open Font License 1.1, no
Google Fonts CDN. Inter for headings (700/800) and body (400/500/600),
JetBrains Mono for code and file names. Scale: H1 40/48, H2 30/38,
H3 22/30, body 16/26, small 14/22, mono 14/22. Mobile H1 30/38. Never
body text below 14px.

Urdu/Arabic/Hindi tool input and output areas use Noto Naskh Arabic
(@fontsource, OFL) with `dir="auto"`, so right-to-left text renders and
aligns correctly.

### Tokens and components

CSS variables for colors, spacing (4/8/12/16/24/32/48/64/96), radius
(6 inputs, 10 buttons, 14 cards, 20 panels, 999 pills), shadows, borders
(1px; light `#E2E8F0`, dark `#1E293B`), z-index (header 40, modal 60,
toast 70), and motion (120-200ms ease-out). One icon library: Lucide
(ISC), stroke width 2, sizes 16/20/24.

Premium background, CSS only: subtle radial blue/teal glow and a faint
32px grid in both themes, lightweight, no big images, never reducing
contrast, never animated.

Components: Button, Input, Search, ToolCard, CategoryCard, Badge
(Available/Planned/Blocked), Tabs, Modal, Toast, Dropzone, ProgressBar
(real percentage only, otherwise a plain spinner), Empty/Error/Loading
states, Breadcrumb, Header, Footer.

Motion is short and subtle and is disabled under
`prefers-reduced-motion: reduce`.

Themes: CSS variables on `:root` and `[data-theme="dark"]`; first visit
follows the system preference; the switcher saves the choice in
`localStorage`; an inline script sets the theme before first paint, so
there is no flash; the logo switches with the theme.

## C. Responsive

Breakpoints: mobile below 640px, tablet 640-1024px, laptop/desktop above
1024px. Content max width 1200px. No horizontal overflow at any width.

- Navigation: full nav on laptop/desktop; hamburger with an accessible
  slide-down panel on tablet/mobile (Escape closes, focus handled).
- Search: large in the hero, full width on mobile, suggestions below.
- Tool workspace: input and output side by side on desktop, stacked on
  tablet/mobile, output always after input.
- Upload areas: full width, large tap zone on mobile.
- Touch targets at least 44x44px. Readable text on small screens.

## D. Live system status (real, never fake)

Header: small dot plus text label, linking to the System Status page.
States: Green "All Systems Operational", Yellow "Some Services
Experiencing Issues", Red "Service Unavailable", Gray "Status Unknown".
Color is never the only signal: text label plus `aria-live`; the dot is
static under reduced motion.

Real sources only:

1. A free serverless `/api/health` endpoint on the hosting platform.
2. Checks that required site resources actually load.
3. For tools using WebAssembly engines, whether the engine file really
   loads.

A source that is not implemented yet is shown as "Not monitored", never
green. Rules: 5-second timeout, refresh every 60 seconds, pause when the
tab is hidden, show "Last successful check: time", network error shows
Gray, endpoint failure shows Red, partial failure shows Yellow.

System Status page: overall state and per-service rows (name, state,
last checked). No invented uptime percentages or history unless really
stored.

How the frontend gets results: it fetches `/api/health` as JSON, runs
the resource and engine checks in the browser, and combines them by the
rules above. Implementation is built in Prompt 5. Until then the header
status slot stays empty.

## E. Future-proofing

See `docs/design-rules.md` for how to add a tool page, card, category,
or brand asset without breaking consistency.
