# Design: La Frankendesk navigation rows

- **Selectors from zuiddrecht.** The zuiddrecht override already draws its board's rows on Nextcloud's
  navigation (`.app-navigation-entry-link`, `-icon`, `__name`, `.app-navigation-caption__name`) and is
  measured on its demo; the same selectors carry La Frankendesk's values here.
- **Subtle grey.** The board uses #75758a for captions, a step lighter than the set's muted #6b6b80. It
  reaches 4.6:1 on the white navigation. In the dark the muted value (#a9a9bd) stands in.
- **Out of scope.** The current entry (board "Mijn zaken", live "Alle zaken") is a route and data
  difference; the create button stays for a next change.
- **Winning over the light workplace layout.** `workplace-layout.css` pins every row at 34px
  (`min-height: 34px !important`) and 14px. The first measure after #2479 (frankendesk Image run
  46641428443) showed the colours and the inset applied but the rows still 34px and 14px, so the
  height, the size and the line height carry `!important` under `:root`.
- **Second measure (frankendesk #16, run 46644641176).** Rows 40px/15px hold. Captions still 600 in
  #595959: the layout's caption rule ties on specificity and loads later, so the caption rule gains
  `:root`. The create button (34px, 14px) and the row wrapper's 4px corners are set here too.
