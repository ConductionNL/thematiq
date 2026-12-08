# Design
A `::before` on `.launchpad-container`, `inset: 0 calc(50% - 50vw)`, `z-index: -1` under `isolation: isolate`, so it
paints behind the grid and above nothing else; `position: relative` anchors it to the column. The selector keys on the
inline variable (`[style*='--launchpad-look-background']`), so only a dashboard with a look background is touched.
`#app-content-vue` clips the overhang horizontally, as the greeting band already does.
