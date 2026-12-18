## Design

The icon is copy, like the parts' icons: one SVG path validated the same way on both sides (PHP `LoginParts::isPath`,
JS `PATH`), drawn with `fill: currentColor` so the set's button colour carries it. It is one string for every
language. It is only drawn when there is exactly one alternative login, as the SSO label is.
