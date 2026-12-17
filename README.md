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
