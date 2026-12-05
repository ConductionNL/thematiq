# Baarn: the Team files list in the ink, in 46px rows

## Why

Board LpDepartment (ds=baarn) draws the compact files list's names in the ink
(#333, 14px 400) in 46px rows. Live (workspace-demo run 47532607224) drew them
in the link blue, because the NL Design link rule in element-overrides.css
(`a:not(#header a)...`, !important) reaches the row's link, and in 36px rows.

## What changes

baarn.css section 11, launchpad only: `--cn-files-row-padding-block: 12px` on the
compact files list (nextcloud-vue #2879) and the names in `--baarn-color-ink`
with a selector carrying two ids. No other set changes.
