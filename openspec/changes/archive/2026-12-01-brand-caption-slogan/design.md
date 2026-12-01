## Design

A CSS custom property, not a new layout option: the choice belongs to the set's look (as `--thematiq-brand-block`
already tells the script whether the sheet styles the block), needs no admin control and costs no stored key.
The script reads it once, in the same check that reads `--thematiq-brand-block`, and only then swaps the caption.
The slogan comes from `capabilities.theming.slogan`, which Nextcloud already publishes.
