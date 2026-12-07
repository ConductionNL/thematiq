# Design
- The link-tile lookup repeats linkTiles' address rule (a local path of `[A-Za-z0-9_./-]`, no `//`, no `..`) so a pin
  never leads anywhere a tile could not. The pin's href gets Nextcloud's webroot in front, like the menu's other
  local addresses.
- The switch is a CSS custom property, like `--thematiq-pin-current-on-named-page`: a set's sheet decides, no new
  setting or migration. It is read in namedPageHidesCurrent, so pinsSignature redraws the row when it changes.
- The server's pin validation (AppMenuKeys) is unchanged: a person cannot yet drag a link tile onto the bar; an
  administrator's or a seeded pin is drawn. Follow-up if wanted.
