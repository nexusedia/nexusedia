# Nexusedia Design Rules

How to extend Nexusedia without breaking consistency.

## Adding a tool

1. The tool must exist in `docs/tool-catalog.md` with its permanent
   number. Never invent a tool or renumber.
2. Create its registry file `src/registry/tools/<category>/<slug>.ts`
   and add it to `src/registry/index.ts`.
3. Create logic in `src/tools/<category>/<slug>/` (`index.ts`,
   `process.ts`, `process.test.ts`) and UI in
   `src/tools/<category>/<slug>/<SlugInPascalCase>.tsx`.
4. Reuse the shared workspace components. Show only the controls the
   tool declares. Progress is a real percentage or a plain spinner.
   Download appears only after a real result exists.
5. Mark it Available only when it really works and its tests pass.
   Planned and Blocked tools show no working controls.

## Adding a card or category

- ToolCard and CategoryCard are the only card designs. Category tool
  counts are computed from the registry, never hard-coded.
- A new category needs owner approval, a slug in the catalog, a Lucide
  icon (stroke width 2), and a description. Do not add categories
  silently.

## Adding a brand asset

- Logo files live in `public/logo/` as hand-written SVG. Follow
  `docs/brand-and-design-spec.md` for clear space, minimum size, and
  light/dark versions.
- Export PNG sizes from the SVG with Inkscape on Windows. Do not use
  stock images or another icon library.

## Consistency rules

- Colors, spacing, radius, shadows, and motion come from the CSS
  variables in `src/styles/global.css`. No hard-coded colors in
  components.
- Touch targets at least 44x44px, no horizontal overflow, visible focus,
  AA contrast in both themes.
- Urdu/Arabic text areas use Noto Naskh Arabic with `dir="auto"`.
- Never claim processing, privacy, deletion, or status that the code
  does not really guarantee.
