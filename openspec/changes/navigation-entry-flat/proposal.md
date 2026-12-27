# Flat navigation entries from one shared sheet

## Why

Four sets draw the library's settings foldout above the navigation footer as one of the footer entries, each with its own copy of the same rules (baarn, frankendesk, rijkshuisstijl, zuiddrecht). A fix to that row had to be made four times. Story ConductionNL/thematiq#3742 asks for one base with tokens, so a fix lands in every set at once.

## What changes

- A layout option `navigation_entry_style` (`default` or `flat`, default `default`). A set names it in its `layout` block; an administrator can override it like the other layout options.
- While it resolves to `flat`, `css/navigation-entry-flat.css` loads with the navigation sheets. It holds what every flat set draws the same way; the gap between icon and label is the token `--thematiq-nav-settings-gap` (12px by default).
- The four sets name `flat` and drop their copies. Each keeps only what is its own (height, padding, colour, type) in its token-overrides file.

## Impact

No visual change intended for the four sets. Every other set is unchanged: the option is `default` for them.
