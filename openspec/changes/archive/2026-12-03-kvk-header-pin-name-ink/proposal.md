---
kind: code
---

## Why

compdiff kvk-Header (reports/kvk/20261202-0756, thematiq 1206a24) still flags Intranet, Pipelinq, Agenda and
Mail petrol (rgb(0, 82, 110)) where board kvk/Header draws them in the body ink #343434. kvk-header-pin-ink
coloured the pin link, but with top bar titles on (as the KvK demo runs) the name is a
`.thematiq-app-pins__name` span, and NL Design's `#header *` rule (css/systems/nldesign/theme.css) paints every
element in the bar in the header colour with `!important`. The link is #343434, the text in it is petrol.

## What changes

KVK only (css/token-overrides/kvk.css): the pin ink rule also covers the name span of a pin that is not the
open app. No shared sheet and no other set changes.
