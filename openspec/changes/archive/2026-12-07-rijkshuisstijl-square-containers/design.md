# Design

The board look declares its card radius on `.cn-look-board`; the set redeclares it there inside
`#content`/`#content-vue`, one step more specific (as kvk.css does). A dialog carries
`cn-look-board` on its own teleported container outside the content area, so it keeps its radius
as Ruben asked. Containers with a literal radius in the library get `border-radius: 0 !important`
by class, as sections 10 and 12 do.

Considered: setting `--border-radius-element` to 0. Not chosen: that is the control radius, which
Ruben keeps.
