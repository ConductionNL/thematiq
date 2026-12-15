# Proposal: first-paint-page-column-options

## Why

Found live 4 Dec (launchpad live lane): kvk and rijkshuisstijl hold launchpad's loaded start page in a 1280px column
with 10px between cards, while launchpad's loading shell ran the full width with 8px, so at 1440px the page moved
80px sideways at hand-over. Launchpad's change first-paint-page-column gives the shell two options for this,
defaults unchanged.

## What

kvk and rijkshuisstijl set `--lp-first-paint-column-width: 1280px` and `--lp-first-paint-item-margin: 10px` next to
their loading card options. No other set names them.
