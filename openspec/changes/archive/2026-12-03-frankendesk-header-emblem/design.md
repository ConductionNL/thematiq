## Design

Both brand blocks already draw their logo as a `::before` background, so the emblem is a background swap and a
width: the mark's viewBox is 114 by 104, 33px wide at the bar's 30px height. `--nldesign-emblem-url` is emitted
by `LogoLayerService::emblemDeclaration()` for every set that ships `<set>-emblem.svg`; the fallback keeps the
wordmark logo when an instance has none. The caption option (`--thematiq-brand-caption`) stays generic in
`js/header-brand.js`; La Frankendesk simply no longer sets it, so the caption is the theming name.
