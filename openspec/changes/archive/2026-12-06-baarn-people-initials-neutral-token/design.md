# Design
A placement's `styleConfig.cssVars` sit inline on its wrapper, inside `#launchpad-app`, so a token defined on
`#launchpad-app` is inherited where `var(--cn-people-initials-neutral-bg, <fallback>)` is resolved. No selector
targets `.cn-people-widget` any more.
