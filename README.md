# Nexusedia

**All Your Files. All Your Tools. One Place.**

Nexusedia is a free, professional, international online tools website.
Every tool does real processing with free, open-source libraries — no AI
APIs, no paid APIs, no API keys, and no fake results.

## Principles

- **Real tools only.** No fake progress bars, fake results, or fake
  downloads. If a tool cannot work reliably, it is not shipped as working.
- **Free and open source.** Every library is license-checked
  (MIT / Apache / BSD preferred). No paid services anywhere.
- **Honest status.** Tools are marked Available or Planned. Planned tools
  are never presented as working, and no processing or privacy claim is
  made for a tool until its code really guarantees it.
- **Fast and accessible.** Static-first pages, light and dark mode, and a
  fully responsive layout for mobile, tablet, and desktop.

## Tech stack

- [Astro](https://astro.build) — static-first site framework (MIT)
- [TypeScript](https://www.typescriptlang.org) — typed code (Apache-2.0)
- [Tailwind CSS](https://tailwindcss.com) — styling (MIT)
- Inter and JetBrains Mono — self-hosted fonts (SIL Open Font License 1.1)
- Free static hosting (Cloudflare Pages)

## Project structure

```text
config/            Site configuration and featured tools
docs/              Brand and design spec, design rules, tool catalog
public/            Logo files, favicon, web manifest
scripts/           Registry generator and validation scripts
src/components/    Reusable UI components
src/layouts/       Page layouts
src/pages/         Routes (home, tools, categories, info pages)
src/registry/      One registry file per tool, plus categories and index
src/styles/        Global CSS and theme design tokens
src/tools/         Tool logic and UI, grouped by category
```

## Tool catalog

The only approved tool list is [docs/tool-catalog.md](docs/tool-catalog.md):
175 tools in 11 categories, numbered 1 to 175. Registry files are generated from it:

```powershell
node scripts/generate-registry.mjs
npm run check:registry
```

## Adding a tool

1. Create one registry file in `src/registry/tools/<category>/<slug>.ts`.
2. Add it to `src/registry/index.ts`.
3. Create the tool logic in `src/tools/<category>/<slug>/`.
4. Mark it Available only when it really works.

## Brand

Logo files live in `public/logo/`. Colors, typography, design tokens, and
usage rules are documented in
[docs/brand-and-design-spec.md](docs/brand-and-design-spec.md).

## Status

173 of the 175 catalog tools are built and marked Available. The two
legacy PowerPoint conversion tools (PPT to PPTX and PPTX to PPT) remain
Planned because no free, reliable, license-safe browser method exists for
the old binary PowerPoint format yet. Tools process files in the browser,
so user files are not uploaded for processing.

## License

The Nexusedia name, logo, and website content belong to the project owner.
Third-party open-source libraries remain under their own licenses, which
are checked before use.
