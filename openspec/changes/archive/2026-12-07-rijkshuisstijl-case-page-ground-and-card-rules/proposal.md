# The case page's ground, side column and card rules in the Rijkshuisstijl set

## Why
Board `rijkshuisstijl/DqNota` draws the case page on the cool-grey 50 ground, its side column 360px
next to a 732px body, and a cool-grey hairline under the title of every catalogue card (Parafen,
Documenten, Taken, Verloop). Measured on the ministry demo (workspace-demo run 47515882087): page
background white, side cards 300px and body cards 799px wide (size flags on every card), no
separator under the card titles (separator flags on Parafen, Documenten, Taken).

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 16: the case page's content area on cool-grey 50,
  the board look's side column 360px, and the catalogue cards' header closed by a 1px cool-grey 300
  line inside a 24px inset.
- Only the rijkshuisstijl set loads the file; other sets do not change. nextcloud-vue and dossiq do
  not change.
