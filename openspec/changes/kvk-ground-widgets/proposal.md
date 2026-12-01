# kvk: widgets on the page ground

## Why
Board kvk/LpStart heads "Nieuws van KVK" and "Werkinstructies" on the page ground; launchpad draws such a widget
borderless (launchpad #2911, `styleConfig.surface: 'ground'`), but the kvk set pads every widget header 20px 22px 8px,
so the heading would sit inset from the column edge. The board's news cards close on the set's orange line.

## What changes (css/token-overrides/kvk.css only)
- A borderless widget's header: padding 0, 14px above its items.
- `--launchpad-announcement-card-accent` is the set's highlight border colour.
Other sets are untouched.
