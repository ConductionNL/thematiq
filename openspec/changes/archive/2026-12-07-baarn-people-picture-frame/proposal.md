# Baarn: the people picture frame

## Why
Board LpToday "New colleagues" (`&ds=baarn`) draws each new colleague as a picture placeholder: the initials in a 44px
tile with a 2px white frame and a 1px hairline ring, initials at 14px (a 48px tile). Live drew a bare 44px badge
(compdiff run 47617811872).

## What changes
In `css/token-overrides/baarn.css` only, on the launchpad app: nextcloud-vue's people list picture frame variables
(`--cn-people-list-picture-border`, `-ring`, `-radius`, nextcloud-vue#3096) and 14px initials for that picture. Only a
placement with `listAvatar: 'picture'` reads them; plain initials badges and every other set keep their look.
