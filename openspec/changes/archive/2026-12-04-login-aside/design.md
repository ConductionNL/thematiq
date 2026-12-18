## Layout

Nextcloud's guest layout is `body#body-login > .wrapper > .v-align > (header, .guest-content)` with
`footer.guest-box` after the wrapper. The body itself becomes the 560px column (flex column, 48px
72px padding) so the footer can sit at its foot with `margin-top: auto`; the aside is `position:
fixed` from the column's end to the window's end, so it needs no wrapper of its own and does not
depend on the login card's markup. The page watermark (`body::before`) moves into the aside's
`::after`, as the board draws it there.

The stripe on the login card is the card wrapper's `::before`; with an aside it becomes `position:
fixed; top: 0` across the window. The card's backdrop filter is removed in this mode (a filter would
make the card the containing block of a fixed descendant).

## Text only

Every value is written with `textContent`; markup in the copy is shown as text.

## Measured (Chromium harness, 1440 by 1020, kvk cascade)

Aside x=560 w=880; figures at (632, 120), 358 wide, 4px orange bottom line; feature at (632, 287)
736 wide on petrol; intro title 40px at (72, 124); footer under a hairline at the column's foot; band
6px fixed at the top. Board: column 560, panel cards at left 72 / top 120 inside the panel, 20px gap.
