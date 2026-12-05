# Design

All corners come from tokens the kvk override file already owns, plus one rule on the library's class names for the
corners the library hardcodes. The rule sits in the kvk file only, so Zuiddrecht, Baarn, Rijkshuisstijl and
Frankendesk keep their corners. Dialogs read `--cn-board-card-radius` too (nextcloud-vue `css/dialog.css`), so the set
gives `.cn-dialog-board` its 8px back explicitly.

The header's create menu (board kvk/CreateMenu) reads `--border-radius-container-large` in the shared sheet
(`css/header-workplace.css`). A dropped menu keeps the boards' 8px like a dialog, so the kvk file sets its radius back
to 8px on `.thematiq-quick-add__menu`. Found by compdiff run 47515579507 (CreateMenu `header: menu` radius 8 to 0).
