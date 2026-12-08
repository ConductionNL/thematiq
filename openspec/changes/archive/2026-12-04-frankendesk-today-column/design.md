# Design

Board LpToday (design-system screens-src/frankendesk/LpToday.dc.html) at 1440: the page is `max-width:1280px;
padding:0 32px`, cards 16px apart, tiles `.f-tile` (padding 18px 12px 16px, #fff, 1px #e2e2ea, radius 4px, icon
28px #4844ad, label 14px/500 #303040). GridStack writes its item margins inline, so the set redeclares
`--gs-item-margin-*` with !important, as the kvk set does for board kvk/LpStart. The tile writes its colours as
inline custom properties; the set redeclares `--tile-bg-color` and `--tile-text-color` with !important. Icon-only
tiles keep their block of colour (other boards draw them that way).
