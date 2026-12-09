# Proposal: zuiddrecht draws the Team files names in the ink

## Why

Board LpDepartment (zuiddrecht) draws the compact files list's names ("Team files") in the ink, rgb(27, 28, 29), at
14px 400. Live (sandbox of the zuiddrecht-boards seed, 5 Dec 2026) drew them in the link blue rgb(54, 105, 165): the
NL Design link rule in element-overrides.css (`a:not(#header a)...`, !important) reaches the row's link, as it did in
baarn (baarn-team-files-rows).

## What changes

`css/token-overrides/zuiddrecht.css`, launchpad only: the compact files list's names in `--color-main-text`, with a
selector carrying two ids (as baarn's section 11). The row height is not touched (only baarn sets
`--cn-files-row-padding-block`). No other set changes.
