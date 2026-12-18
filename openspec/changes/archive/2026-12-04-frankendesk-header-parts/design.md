# Design: La Frankendesk header parts

- **Restate, not change, the hairline bar.** `header-hairline.css` already declares the name 17px 600 and
  the caption 12px, but a later La Suite element rule wins on the live page. The override loads last and
  restates them with `:root` and `!important`, for this set only.
- **Colours through tokens.** Text #303040 is `--frankendesk-workplace-text`, violet #4844ad
  `--frankendesk-workplace-link`, light violet `--frankendesk-workplace-active`, #75758a
  `--frankendesk-workplace-subtle`; each has its dark value already.
- **Out of scope.** The logo width and the brand inset (the logo is measured 37px against the board's
  151px wordmark) and the search's 1px edge need a look at the live DOM first.
