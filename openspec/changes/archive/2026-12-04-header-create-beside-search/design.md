# Design: the create button stands directly right of the search

## Decisions
- **The DOM, not `order`.** Nextcloud 35 puts the search in `.header-center` and the bell in
  `.header-end`, so no flex `order` can bring the button beside the field from the end column. The
  script inserts the button after the search in the search's own parent, on 34 and 35 alike.
- **The field in the flow, the pair centred.** The absolute centre cannot hold a second item beside
  it. The field takes the pinned-apps geometry (in the flow, up to 560px, at least 160px) with
  `margin-inline: auto 8px`, the button `margin-inline-end: auto`, so the free room splits on both
  sides of the pair.
- **Specificity under the sets.** The layout sheets load after the token-set layers, so the shared
  rules stay at (2,2,1) for the field and (2,1,1) for the button (`:where()`), under kvk's
  `:root ... :has(.thematiq-quick-add)` and the hairline bar's `:not(#x)` rules, which keep drawing
  their own pair.
- **The layout budget.** REQ-TQSS-007 caps the layout CSS of a Zuiddrecht page; the field rule joins
  the pinned-apps rule's selector list and the sheet's header comment is shorter, so the page stays
  under the cap.
