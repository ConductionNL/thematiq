# Design

The rule stays the same colour and position; only the box that carries it changes, because the
board draws it as a separate 2px element under the 72px row. A background band plus 2px of padding
keeps the header's 74px and the row's 72px.

The search field: the shared workplace header lets it shrink (flex-shrink with the bar's end at
1000) so the pins never fold too early. The board keeps 247px at 1440; from 1280px the set makes
the field rigid; below that it gives way as before.

Tokens only: `--rijkshuisstijl-color-lintblauw-300`, `--nldesign-color-primary`.
