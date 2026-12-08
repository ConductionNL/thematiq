# Design: the hairline bar after board Header (#1295)

- The change is confined to two sheets that only the hairline style and the frankendesk set load, so
  no new option is needed: the hairline style *is* the La Frankendesk bar, and its old default is no
  one else's behaviour.
- Pins: the same text-tab approach kvk uses (`data-thematiq-name` written by `::after` when there are no
  top bar titles), so it works with and without `menu.topBarTitles`.
- Search: in the flow of the bar's end, as kvk's labelled-create variant does, but unconditional for the
  hairline bar. Selectors carry `:not(#x)` to outrank header-workplace's pinned and titled field rules.
- Bell: reuses js/header-bell.js and its custom property; only the badge colours are the set's.
