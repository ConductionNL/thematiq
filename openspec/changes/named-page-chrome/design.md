## Decisions

- Address keys live in the existing `search_placeholders` map rather than a new key: one place for the words, and an
  app id never starts with `/`, so old maps keep their meaning.
- The browser picks the entry (state `search-placeholder-pages`), not the server: LaunchPad moves from its start page
  to a dashboard without a reload.
- "Page that names itself" reuses `data-page-name`, already published by LaunchPad and read by the brand block, so the
  brand, the pin and any later chrome agree on what a named page is. The opt-in is a CSS custom property on the pin
  row, the same channel as `--thematiq-brand-name`.
- The pin loses `aria-current` itself, not only its look, so assistive technology hears the same as the eye sees.
