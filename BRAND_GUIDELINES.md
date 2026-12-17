# Zeta Brand Guidelines (Phase 01 - Foundation)

## Status
- **IMPLEMENTED (foundation):** core mark + SVG logo variants + app icons + manifest/tauri metadata updated.
- **VERIFIED:** `typecheck`, `lint`, `test:ts`, `build:web` pass (2026-03-13). Visual GUI smoke not captured.
- **NOT COMPLETE:** full 3-concept exploration package and full app-wide rollout still pending.

## Brand direction (selected for current implementation)
- **Name:** Zeta
- **Product:** CP Learning Studio (C++17 + Python learning workspace)
- **Visual concept:** geometric "Z" path + node/graph motif (learning roadmap / algorithms / connections) inside a rounded tech tile.
- **Tone:** technical, calm, focused, modern; not playful/noisy.

## Logo assets (source of truth)
Location: `apps/desktop/public/brand/`
- `zeta-mark.svg` — primary dark-background mark (default)
- `zeta-mark-light.svg` — light-background mark
- `zeta-mark-mono.svg` — monochrome mark
- `zeta-logo-horizontal.svg` — horizontal lockup
- `zeta-logo-vertical.svg` — vertical lockup
- `zeta-logo-compact.svg` — compact mark for small spaces
- `favicon.svg` — web favicon (SVG)

Legacy/public compatibility copies:
- `apps/desktop/public/favicon.svg`
- `apps/desktop/public/cz-icon.svg` (legacy filename; content is Zeta mark)
- `apps/desktop/public/zeta-mark*.svg`, `zeta-logo-horizontal.svg`

## Color system (brand core)
- Background/base: `#0F172A` (slate-950)
- Primary accent: `#38BDF8` (sky/cyan)
- Secondary accent: `#818CF8` (indigo)
- Neutral text: `#E2E8F0` / `#94A3B8`
- Light surface: `#F8FAFC`

Usage rules:
- Use gradient accent sparingly (logo, key highlights, active states).
- Keep content surfaces readable (high contrast, no low-opacity body text).
- Do not introduce additional random accent colors for the same meaning.

## Typography
- UI/content: system sans fallback stack (existing app stack in `apps/desktop/src/styles.css`)
- Code/editor: JetBrains Mono (with ligatures enabled in IDE/editor contexts)
- Brand wordmark: geometric sans styling (SVG wordmark)

## Icon style
- Library: Lucide React (`lucide-react` already installed)
- Central entrypoint: `apps/desktop/src/components/icons/AppIcon.tsx`
- Registry: `apps/desktop/src/components/icons/registry.tsx`
- Default stroke: `1.8` (consistent)
- Sizes: sm=16, md=20, lg=24 (default md)
- Always provide accessible label for meaningful icons; decorative icons use `aria-hidden`.

## Usage rules
- Do not mix multiple logo concepts in production UI.
- Prefer SVG brand assets for app/web/desktop branding.
- Use Lucide icons for UI actions/navigation/status; keep custom SVG only for brand marks/illustrations.
- Keep spacing around logo mark (minimum clear space ~= 20% of mark size).

## Files updated in this phase (brand foundation)
- `apps/desktop/public/brand/*`
- `apps/desktop/public/*icon*`, `apps/desktop/public/favicon*`, `apps/desktop/public/manifest.webmanifest`
- `apps/desktop/src-tauri/icons/*`, `apps/desktop/src-tauri/tauri.conf.json`
- `apps/desktop/index.html`
- `apps/desktop/src/components/icons/AppIcon.tsx`
- `apps/desktop/src/components/icons/registry.tsx`
- `apps/desktop/src/App.tsx`, `apps/desktop/src/styles.css`

## Remaining Phase 01 work
- Apply icon system to all remaining views/states.
- Finalize tokenized design system (light/dark semantic tokens) and align components.
- Add concept exploration record (3 concepts) and visual QA screenshots/checklist.
