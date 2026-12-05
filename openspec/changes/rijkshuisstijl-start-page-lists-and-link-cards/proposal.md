# The start page's lists, link cards and news cards in the Rijkshuisstijl set

## Why
Board `rijkshuisstijl/LpToday`, measured on the ministry demo (workspace-demo run 47518830044,
30 high / 3 medium), flags:
- "Vandaag eerst" and "Agenda": no hairline under the title, 8 and 6px too little room below it.
  The board's list rules every row on its top, so the first rule sits under the title.
- The eight quick links and the four "Werkwijzen" cards: the label reads as a meta line (14 and
  15px medium) where the board writes a 16px semibold title; the line under it is 13px, not 14px.
- The three news cards: a 4px bottom bar where the board draws one hairline all round; the
  category a rounded pill instead of a square white label.
- "Directie Beleid": the card title 24px where the board titles the team strip 16px.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 17, scoped to the classes of launchpad's
  attention, calendar and announcements widgets and nextcloud-vue's links and people widgets.
- Only the rijkshuisstijl set loads the file; other sets do not change. launchpad and
  nextcloud-vue do not change.
