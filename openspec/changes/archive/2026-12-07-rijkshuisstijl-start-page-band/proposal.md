# The start page's band and ground in the Rijkshuisstijl set

## Why
Boards `rijkshuisstijl/LpToday` and `rijkshuisstijl/LpTeamLead` draw the greeting (date line, heading,
sentence, figures) on a white band across the window, closed by a 1px cool-grey line, and the cards
on the cool-grey 50 ground under it. On the ministry demo (workspace-demo run 47335266243) the whole
page is white, so the cards float without the ground the boards give them.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 9e: launchpad's content on the cool-grey 50 ground
  when it holds a title widget; the title widget's grid item drawn as the white band across the
  window (the same technique as La Frankendesk's greeting band).
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default do not
  change. Launchpad does not change.
