# Proposal: first-paint-card-options

## Why
Ruben (4 Dec 2026): launchpad's loading page must look like the loaded dashboard in every house style. Launchpad's
first-paint shell now reads `--lp-first-paint-card-radius` (default 12px) and `--lp-first-paint-card-accent` (default
the card's 1px frame) (launchpad change first-paint-ground-and-corners). The kvk and rijkshuisstijl sets draw their
loaded widget cards square, kvk with a 4px orange top line, so their loading cards were rounded and line-less.

## What changes
- `kvk.css`: `--lp-first-paint-card-radius: 0px`, `--lp-first-paint-card-accent: 4px solid` the set's highlight.
- `rijkshuisstijl.css` section 9: `--lp-first-paint-card-radius: 0px`.
Every other set (zuiddrecht, baarn, ...) names neither and keeps launchpad's default.
