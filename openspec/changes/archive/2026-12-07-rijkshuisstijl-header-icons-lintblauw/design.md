# Design

The workplace header paints both icons as a mask over `background-color: currentColor`. Setting the
colour on the icon element itself is the narrowest rule that reaches the paint; tokens only.
