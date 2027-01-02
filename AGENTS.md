# Project Guidelines — Climate Tile Extension Card

## Overview

Custom Home Assistant Lovelace card (`climate-tile-ext-card`) that **directly extends** Home Assistant's core Tile card (`hui-tile-card`) for `climate` entities, distributed via HACS (`hacs.json` -> `dist/climate-tile-ext-card.js`).

Use the `.agents/skills/home-assistant-card/SKILL.md` skill when creating, modifying, reviewing, or debugging the card, its visual editor, or its HACS/Lovelace integration.

## Tech Stack & Build

- **Framework**: TypeScript + **Lit 3** (`lit`), bundled as an ES module with **Vite 8** (`vite.config.ts`, entrypoint `src/main.ts`, output `dist/climate-tile-ext-card.js`).
- **TypeScript**: Configured in `tsconfig.json` (`experimentalDecorators: true`, `useDefineForClassFields: false`, `strict: true`, `noEmit: true`).
- **Build command**: `npm run build` (runs `npm run typecheck && vite build`; dev watch + serve on port 4000 via `npm run watch`).

## Architecture & Conventions

- **Custom Elements** (`src/main.ts`):
  - `climate-tile-ext-card` (`ClimateTileExtCard` in `src/card.ts`)
  - `climate-tile-ext-card-editor` (`ClimateTileExtCardEditor` in `src/editor.ts`)
  - Registered on `window.customCards` with `preview: true` and `configurable: true`.
- **Core Tile Card Delegation** (`src/ha-tile-loader.ts`, `src/card.ts`):
  - Wraps the real Home Assistant `<hui-tile-card>` element created via `window.loadCardHelpers()` so all core Tile card behavior, HVAC state colors, badges, features, actions, and future HA core updates are inherited automatically.
  - When `show_temperature_in_icon` is enabled, injects a scoped `<style>` and a `<span slot="icon" class="climate-tile-ext-temp resolution-X">` inside `<hui-tile-card>`'s `<ha-tile-icon>` (hiding `<ha-state-icon slot="icon">` while active) and inherits `--tile-icon-color` from HA's climate HVAC state colors.
  - Uses `temperature_sensor` when configured, falling back cleanly to the standard climate icon if the external sensor is unavailable or non-numeric.
- **Visual Editor** (`src/editor.ts`):
  - Renders a dedicated extension section (`show_temperature_in_icon`, `temperature_sensor`, `temp_resolution`) above the real core `<hui-tile-card-editor>` (loaded via `hui-tile-card.getConfigElement()`, or through `src/core-config-editor.ts` on Home Assistant 2027.1+, where the Tile form comes from `getConfigEditor()`), merging `config-changed` events while preserving `type: "custom:climate-tile-ext-card"`.
  - Keep `src/translations/*.json` and `src/localize.ts` in sync when adding or renaming extension editor fields/options.
- **Styles**: Separated into `src/card.styles.ts` and `src/editor.styles.ts`.

## Testing & Local HA Dev

- **Unit tests** (`tests/unit/*.test.ts`): Vitest with `happy-dom` (`vite.config.ts`).
  - Run: `npm test` (or `npm run test:coverage`)
- **E2E tests** (`tests/e2e/card.spec.ts`): Playwright against `tests/e2e/harness/server.mjs` on `http://127.0.0.1:4173` (`playwright.config.ts`).
  - Run: `npm run test:e2e`
- **Full validation**: `npm run test:all` (runs unit tests, type-check + Vite build, and Playwright E2E tests).
- **Local Home Assistant instance**: Configured in `.hass_dev/` (Docker via `npm run start:hass`, port 8123). Do not commit untracked runtime files under `.hass_dev/` (covered by `.gitignore`).
- **Pre-release Home Assistant**: `npm run start:hass:beta` / `start:hass:dev` (`scripts/start-hass.mjs`) run a copy of `.hass_dev` kept in the ignored `.hass_run/`.

## PR Titles & Release Notes

The Release workflow drafts notes with GitHub's generator, which groups PRs by label (`.github/release.yml`). `.github/workflows/label-pr.yml` sets those labels from the PR title, so use Conventional Commits titles: `type(scope): subject`.

| PR title | Label | Section |
|---|---|---|
| any type with `!` (e.g. `feat!:`) | `breaking-change` | 💥 Breaking Changes |
| `feat`, `perf` | `enhancement` | ✨ New Features |
| `fix` | `bug` | 🐛 Bug Fixes |
| scope `localize`, `i18n`, `translations` | `translations` | 🌍 Translations |
| `docs` | `documentation` | 📚 Documentation |
| `chore`, `ci`, `build`, `refactor`, `test`, `style` | `maintenance` | 🧰 Maintenance |
| scope `deps`, `deps-*` | `dependencies` | ⬆️ Dependency Updates |
| anything else | none | 📦 Other Changes |

Scope rules win over type rules. Add the `ignore-for-release` label to leave a PR out of the notes. When adding a label to the workflow, create it in the GitHub repository too.

## Dependabot Handling ("handle Dependabot")

Whenever the user asks to check or handle Dependabot PRs or alerts, follow [`.agents/rules/dependabot-procedure.md`](.agents/rules/dependabot-procedure.md). This is an exception to the usual commit rules: commit to a side branch, push it, open a PR and merge it when green, without asking again.

## Code Review Strategy

Use the `.agents/skills/code-review/SKILL.md` skill for code reviews, PR reviews, and pre-commit audits. It orchestrates three parallel read-only subagents—**UI Developer Expert**, **HA Custom Card Developer Expert**, and **Red Team Expert**—and synthesizes their findings into a single severity-ranked report.

## Git Commits

- Always ensure commits in this repository are authored by `dmatik <dmatik@gmail.com>` (`git config --local user.name "dmatik"` and `git config --local user.email "dmatik@gmail.com"`).
