# The case page's section cards in the Rijkshuisstijl set

## Why
Board `rijkshuisstijl/DqNota` draws the nota's overview sections (Gevraagd besluit, Kerngegevens,
Kern van de nota) as the source's card: square, a cool-grey hairline, a 24px bold lintblauw title.
Measured on the ministry demo (workspace-demo run 47335266243), Dossiq draws them with 12px corners
and a 15px semibold grey title: compdiff flags radius, title size, weight, colour and inset.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 10: Dossiq's `case-overview-sections__card`
  square with the set's hairline, padded 20px 24px; its title 24px bold in the primary at 1.25.
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default do
  not change. Dossiq itself does not change.
