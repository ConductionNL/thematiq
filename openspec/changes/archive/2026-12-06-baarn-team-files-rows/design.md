# Design

The NL Design link rule carries one id (`:not(#header a)`) and six classes; the
set's rule uses `body:not(#body-login) #launchpad-app` (two ids) so it wins
without touching the shared rule, which would change every set. The row height
uses nextcloud-vue's variable; before that release the variable is inert and
the rows keep 7px.
