# Design
A set-scoped rule, because the library fixes `border-radius: 50%` without a token. The selector
`:root body .cn-people-widget ...` outranks the library's scoped rule wherever a people list renders, so every app in the
set draws the same square marks. The avatars layout's overlapping badges stay round (not on these boards).
