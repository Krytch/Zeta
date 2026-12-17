# Zeta design system

Central interface tokens are declared in `apps/desktop/src/styles.css`:

- Brand: sky, indigo, cyan and dark surface.
- Icon: centralized sizes and stroke width.
- Radius: xs, sm, md, lg and full.
- Spacing: 4, 8, 12, 16, 20 and 24 px.
- Typography: Be Vietnam Pro for UI and JetBrains Mono/Cascadia Mono for code.
- Themes: `:root` for dark and `:root[data-theme="light"]` for light.

Modules should reuse existing semantic tokens (`--bg`, `--bg-elev`, `--text`, `--muted`, `--accent`, `--accent-2`, `--ok`, `--warn`, `--danger`) instead of defining isolated colors.
