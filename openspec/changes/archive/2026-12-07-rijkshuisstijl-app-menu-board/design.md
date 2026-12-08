# Design

`AppMenuService::KEYS` gets `title`; `resolveMenu` already picks the request's language and lets the
override win key by key. `js/app-menu.js` `title()` uses `menu.title` before `labels.title`, and
`hintAtTitle()` accepts either, so `hint_place: "title"` keeps working with a custom title.

The board's line beside the title ("Ministerie van Voorbeeldzaken · directie Beleid") is the
`hint` with `hint_place: "title"`: the slot beside the title, filled by configuration.

The menu settings clamp columns to 2..5; the board wants six. The set's sheet sets the grid to six
columns in CSS; the fold still counts `columns × rowsAboveFold` places, which is more than the
ministry's nine apps, so nothing folds.

The panel moves under the brand with `--thematiq-app-menu-shift-x: -168px` (board 48px from the
window under a button at 298; Nextcloud places it 82px left of the button).
