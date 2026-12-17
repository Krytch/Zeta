# Zeta Icon System (Phase 01 - Foundation)

## Status
- **IMPLEMENTED:** centralized Lucide-based icon wrapper + registry; top navigation migrated.
- **VERIFIED:** `npm run typecheck`, `npm run lint`, `npm run build:web` pass (2026-03-13).
- **NOT IMPLEMENTED:** full app-wide icon migration.

## Stack
- Icon package: `lucide-react` (workspace dependency present)
- Wrapper: `apps/desktop/src/components/icons/AppIcon.tsx`
- Registry/map: `apps/desktop/src/components/icons/registry.tsx`

## API
```tsx
import { AppIcon } from "./components/icons/AppIcon";

<AppIcon name="home" />
<AppIcon name="search" size="sm" />
<AppIcon name="warning" label="Cảnh báo" />
```

Props:
- `name`: key from registry (typed)
- `size`: `sm | md | lg` (16/20/24)
- `strokeWidth`: default `1.8`
- `label`: accessible label (`aria-label` + `role="img"`)
- `className`: optional styling hook

## Size & style rules
- `sm` (16): dense nav/meta/chips
- `md` (20): default buttons/section actions
- `lg` (24): headers/empty states/feature cards
- Stroke: `1.8` default; keep consistent across the same surface
- Color: inherit current text color (`currentColor`) for UI icons

## Registry groups (current)
- Navigation: home/wiki/exercises/ide/visualizer/graph/mapset/stl/settings/admin
- Actions: search/filter/sort/add/edit/delete/save/copy/download/upload/share/refresh/back/next
- Status: success/warning/error/info/loading
- Domain: lessons/problem/timer/code/test/profile/notification/sync/cloud/offline

## Migration rules
- Replace emoji/ad-hoc inline icons with `AppIcon` where UI meaning is the same.
- Keep brand logos/marks as SVG assets (not Lucide).
- Do not import random icons directly inside feature views; add to registry first.
- For icon-only buttons, pass `label`.

## Current adoption
- Adopted: `apps/desktop/src/App.tsx` top navigation.
- Pending: Home/Exercises/IDE/Wiki/Knowledge/WikiArticle/Visualizer/Graph/Mapset/STL/Settings/Admin/Auth/Notes/Sync/Toolchain/Profile/empty-error-loading states.

## Next migration pass (recommended)
1. `HomeView`, `SettingsHubView`, `WikiView` (high visibility)
2. `ExercisesView`, `IDEView` (action-heavy)
3. `VisualizerView`, `GraphView/MapsetView`, `AdminView/ProfileView`
4. Sweep for remaining inline SVG icons that are not brand marks
