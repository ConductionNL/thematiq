# Proposal: the unread mark on the bell is red in every house style

## Why

Ruben (4 Dec 2026, via the workspace-demo session): when there is an unread notification, the dot on
the header's bell must be red, in every house style. Measured live on Nextcloud 34 with two unread
notifications, before this change: kvk drew its count on orange (#ff9300), zuidwaard on the sun
(#f28c28), rijkshuisstijl and vaartveld kept Nextcloud's own dot in the header's icon colour
(#0f172a, #1b1c1d), frankendesk's plain dot was Nextcloud's fixed orange (#ff4402). Only zuiddrecht
was red, because its accent happens to be.

## What changes

One token, not a per-style override: `--thematiq-bell-unread` (fill) and
`--thematiq-bell-unread-text` (the figures on a count), declared in `css/error-contrast.css` (the
shared sheet every NL Design set loads) at zero specificity, defaulting to the set's own error red
and to the label the error button paints on it. The workplace header's dot, the count badges of kvk,
zuidwaard and frankendesk, and Nextcloud's own SVG dot on every other header read it. frankendesk
names its board's rouge (#e1000f) as the token. No extra stylesheet request.

design-system#1349 (demo-business-style) already redrew board zuidwaard/Header with the red count.

## Impact

Every set's unread mark turns its error red. The navigation badges keep their own colour.
