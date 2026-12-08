# The case page's head as the source card in the Rijkshuisstijl set

## Why
Board `rijkshuisstijl/DqNota` draws the case head (chips, title, buttons, stage bars) inside a white
square card with the cool-grey hairline, 24px in, and writes the title 30px bold lintblauw at 1.25.
Measured on the ministry demo (workspace-demo run 47505260067): the head sits on the ground, the
title 28px in the ink at 1.2 (pageHeader flags font, colour, spacing; the head card missing).

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 15: the board look's detail head
  (`.cn-detail-page__header--board`) as a square hairline card padded 24px, and its title as
  section 12's page title.
- Only the rijkshuisstijl set loads the file; other sets do not change. nextcloud-vue and dossiq do
  not change.
