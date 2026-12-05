# Design

All corners come from tokens the kvk override file already owns, plus one rule on the library's class names for the
corners the library hardcodes. The rule sits in the kvk file only, so Zuiddrecht, Baarn, Rijkshuisstijl and
Frankendesk keep their corners. Dialogs read `--cn-board-card-radius` too (nextcloud-vue `css/dialog.css`), so the set
gives `.cn-dialog-board` its 8px back explicitly.
