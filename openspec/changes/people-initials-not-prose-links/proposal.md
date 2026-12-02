# Proposal: a people widget's initials badge is not a link in prose

## Why

Board kvk/LpStart draws the team strip as a row of round initials badges ("SV", "YD", "RH") in the
badge's own ink, never underlined. Live (compdiff kvk 20261202-0756) the badges render underlined
in the link colour: the NL Design and high-contrast link rules underline and recolour every `<a>`
except a short list of links drawn as buttons, and CnPeopleWidget's `layout: 'avatars'` draws each
badge as an `<a class="cn-people-widget__initials">` to the person's profile.

## What changes

Generic (nothing named after a set): `a.cn-people-widget__initials` joins the list of links drawn
as buttons in `css/systems/nldesign/theme.css`, `css/systems/nldesign/element-overrides.css` and
`css/systems/high-contrast/theme.css`. The badge keeps its own colours (`--cn-people-avatars-*`)
and is never underlined, in any state, like a CnAppTile or a CnWeekStripWidget item.

KVK configuration: none; the kvk registratie page already draws its team strip with
`layout: 'avatars'` (launchpad #2998).

## Impact

Only pages that use the avatars layout change; today that is the kvk registratie start page. Other
sets and demos draw no initials badge, so nothing else moves.
