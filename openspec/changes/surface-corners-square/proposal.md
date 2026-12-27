# Square surface corners from one shared sheet

## Why

Three sets draw their cards, tabs, widgets and content container without rounding, and each carried its own copy of the same `body` block (baarn, zuiddrecht, frankendesk). A fix to those radii had to be made three times. Story ConductionNL/thematiq#3742 asks for one base with tokens, so a fix lands in every set at once.

## What changes

- A layout option `surface_corners` (`default` or `square`, default `default`). A set names it in its `layout` block; an administrator can override it like the other layout options.
- While it resolves to `square`, `css/surface-corners-square.css` loads with the layout sheets. It holds the radius tokens the three sets set the same way.
- baarn, zuiddrecht and frankendesk name `square` and drop their copies. baarn and zuiddrecht keep only the app tile's radius, zuiddrecht also the NL Design token that outranks a plain `body`.

## Cascade

The conditional layout sheets are linked after the saved custom overrides, whereas the set's own file loads before them. A custom override of the corner radius tokens on these sets therefore no longer wins unless it is `!important`. This is accepted: the radii are the set's layout, not a theming value, and the administrator's choice is the stored `surface_corners` value.

## Impact

No visual change intended for the three sets. Every other set is unchanged: the option is `default` for them.
