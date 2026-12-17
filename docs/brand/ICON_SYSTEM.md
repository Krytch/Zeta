# Zeta icon system

- Icons use Lucide React through `AppIcon`.
- Registry: `apps/desktop/src/components/icons/registry.tsx`
- Component: `apps/desktop/src/components/icons/AppIcon.tsx`
- Sizes: 14, 16, 18, 20, 24 px.
- Default stroke width: 1.8.
- Decorative icons must be `aria-hidden`; meaningful icons must receive `label`.
- The Zeta brand mark is a custom SVG component in `apps/desktop/src/components/brand/BrandMark.tsx`.
- Avoid Unicode symbols for actionable controls; use the Lucide registry instead.
