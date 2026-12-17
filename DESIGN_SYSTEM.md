# Zeta Design System (Phase 01 - Foundation)

## Status
- **IMPLEMENTED:** existing CSS-variable theme base + brand asset integration + icon sizing conventions.
- **PARTIAL:** tokens exist in `apps/desktop/src/styles.css` but not yet reorganized into a full semantic token spec across all components.
- **VERIFIED:** build/type/lint/tests pass after Phase 01 foundation changes (2026-03-13).

## Design principles
- Calm, technical, readable learning environment.
- Strong hierarchy (navigation -> page head -> content cards -> actions).
- Consistent spacing/radius/icon sizing.
- Minimal motion; respect reduced-motion.
- Dark-first, light-theme supported.

## Token baseline (current source: `apps/desktop/src/styles.css`)
### Color tokens (existing)
- `--bg`, `--bg-soft`, `--panel`, `--panel-2`, `--panel-muted`
- `--line`, `--line-soft`
- `--text`, `--muted`
- `--accent`, `--accent-2`, `--accent-soft`
- `--ok`, `--warn`, `--danger`

### Typography
- UI: `"Be Vietnam Pro", "Segoe UI", "Noto Sans", sans-serif`
- Code/mono: `"JetBrains Mono", "Consolas", monospace`

### Radius / spacing / elevation (current usage patterns)
- Radius: 8px / 10px / 14px / pill (999px) used in UI
- Spacing: 4/6/8/10/12/14/16/18/24px scale (implicit, needs formalization)
- Shadows: soft elevation on header/panels/buttons

### Motion
- Existing transitions: ~120-220ms for hover/active/reveal
- `prefers-reduced-motion` fallback exists

## Component conventions
- **Topbar/Nav:** brand mark + text, icon+label nav items, active state with accent indicator.
- **Cards/Panels:** use `--panel`/`--panel-2`, border `--line`, rounded corners.
- **Buttons:** primary accent for main actions; ghost/secondary for low-emphasis actions.
- **Status colors:** success=`--ok`, warning=`--warn`, danger=`--danger`, info=`--accent`.
- **Icons:** via `AppIcon` only (except brand marks).

## Accessibility baseline
- Visible focus styles (`:focus-visible`) present.
- Contrast should be checked for accent-on-dark and muted text.
- Icon-only controls must include labels.

## Gaps to complete (Phase 01/02 overlap)
- Formalize semantic tokens (`--color-*`, `--space-*`, `--radius-*`, `--shadow-*`, `--font-*`, `--icon-*`).
- Standardize button/input/badge/table/empty-state components across all views.
- Apply consistent icon usage and spacing in every view.
- Add visual QA checklist (desktop + mobile widths + light/dark).
