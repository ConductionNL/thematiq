# Design: Baarn's square top bar

CSS in the set's own override file, the way `rijkshuisstijl.css` squares its bar. The shared
`css/header-workplace.css` already reads `--thematiq-icon-radius` for the bell, the contacts
button, the create button and the person's trigger, and `--thematiq-bell-unread` for the unread
mark; Baarn sets both on `#header`. The search field's button, the initials and the unread mark
have fixed radii in the shared file, so the set squares them with its own rule.

Decision to confirm: the unread mark keeps the bar's 2px white ring around the gold square; the
board's mark is too small to tell.
