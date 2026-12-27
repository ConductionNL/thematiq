# A flush content container from one shared sheet

## Why

Four sets run the page flush to the window, each with its own copy of `--body-container-margin` and `--body-container-radius` set to zero (baarn, zuiddrecht, rijkshuisstijl, kvk). Story ConductionNL/thematiq#3742 asks for one base with tokens, so a fix lands in every set at once.

## What changes

- A layout option `content_container` (`default` or `flush`, default `default`). A set names it in its `layout` block; an administrator can override it like the other layout options.
- While it resolves to `flush`, `css/content-container-flush.css` loads with the layout sheets and zeroes the two tokens.
- The four sets name `flush` and drop their copies. baarn and zuiddrecht keep their own `--body-height`.

## Impact

No visual change intended for the four sets. Every other set is unchanged: the option is `default` for them.
