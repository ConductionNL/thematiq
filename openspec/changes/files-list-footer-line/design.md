# Design: Files list footer line

## Decisions
- **A component of the existing slot, not a new mechanism.** The slot already loads only on themed Files pages of a set that lists components; a footer is one more type in the same block.
- **One line at most.** The first footer component counts; the board draws one line.
- **Placement after the list container.** `.files-list` is the container Nextcloud 34 Files renders the virtual list in; the line goes right after it, outside the table, so it never enters the list's own markup.
- **Satisfied by any footer line after the list.** The redraw check accepts any `.thematiq-files-slot-footer` directly after the list and only removes the line it drew itself, so two copies of the script can never take turns redrawing.

## Not verified here
The selector follows Nextcloud 34 Files' markup; cloud workers have no Docker, so a render on the Office EU demo (:8820) is the coordinator's check.
