# Proposal: Baarn wears the workplace bar of its boards

## Why
Ruben, 4 December 2026: the Gemeente Baarn style in the municipality demo does not match the
boards (identity.conduction.nl/screens with `ds=baarn`). The DqHeader board draws the one-bar
workplace header: the arms as a 34px square, "Gemeente Baarn" over the app's name, the apps grid,
the search with the create button beside it, the bell and the person. The DqSidebar board draws a
264px navigation. The NcLogin board draws the arms large and faint behind the card.

The `baarn` set declared none of that, so the bar stayed Nextcloud's own and the navigation kept
Nextcloud's width. The set ships no arms (they are Gemeente Baarn's): the demo uploads them.

## What changes
- `token-sets.json`, the `baarn` layout block: `header_style: workplace`,
  `workplace_bar_logo: wordmark` (the brand block draws Nextcloud theming's uploaded header logo)
  and `navigation_width: 264`.
- `css/tokens/baarn.css`: the bar logo as a 34px square with no extra gap
  (`--thematiq-bar-logo-width`, `--thematiq-bar-logo-height`, `--thematiq-bar-logo-gap`), and the
  uploaded header logo as the login watermark.
- `css/header-bar-logo-wordmark.css`: the 4px between the logo and the organisation becomes
  `var(--thematiq-bar-logo-gap, 4px)`. The default is today's value, so KVK and every other set
  keep their bar.

## What does not change
No other set changes. The set still ships no logo: without an uploaded header logo the brand
block draws no logo and the login page no watermark.
