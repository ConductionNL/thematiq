# Design: La Frankendesk navigation rows

- **Selectors from zuiddrecht.** The zuiddrecht override already draws its board's rows on Nextcloud's
  navigation (`.app-navigation-entry-link`, `-icon`, `__name`, `.app-navigation-caption__name`) and is
  measured on its demo; the same selectors carry La Frankendesk's values here.
- **Subtle grey.** The board uses #75758a for captions, a step lighter than the set's muted #6b6b80. It
  reaches 4.6:1 on the white navigation. In the dark the muted value (#a9a9bd) stands in.
- **Out of scope.** The current entry (board "Mijn zaken", live "Alle zaken") is a route and data
  difference; the create button stays for a next change.
