# The rijkshuisstijl navigation: box width, counts and Advanced

## Why
The 4 Dec 07:56 measurement of board `rijkshuisstijl/Sidebar` (workspace-demo run 47293232300) still
showed the panel at 300px without its hairline, red 22px counts and an unstyled 40px Advanced row.
The library wraps the `#app-navigation-vue` column in a `.app-navigation` box that kept Nextcloud's
width, and under the board look draws counts as its own `.cn-app-nav__count` pill.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 8b: the 264px width and hairline on the
  `.app-navigation` box; counts 24px on the primary, the attention count donkergeel 500 with ink
  figures; the settings foldout (Advanced) drawn as an entry (54px, 20px link-blue words, filled cog).
- Nothing shared changes; other sets are untouched.
