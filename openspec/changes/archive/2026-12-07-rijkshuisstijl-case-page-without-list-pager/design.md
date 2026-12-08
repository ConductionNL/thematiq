# Design

Same pattern as sections 9 to 12: the set's override layer reaches nextcloud-vue's own class with
`!important`. The pager is a board choice per house style, and the board draws none, so the set
hides it rather than restyling two buttons the board does not have.

Considered: finding why the chevron icons paint empty in this set. Not chosen for this change: the
board has no pager at all, so a working chevron would still be a difference. The empty icon is
recorded as a follow-up in the PR body.
