# Design: the kvk pin name in the body ink

- The span is named directly (`> .thematiq-app-pins__name`) in the existing kvk rule, at the same specificity
  and `!important`, which outranks NL Design's `#header *` (one id) rule.
- The open app's span keeps the header colour (petrol), which is what the board's active pin draws.
- Reproduced and verified on a local Nextcloud 34.0.6 with the kvk set and `menu.topBarTitles` on: a pin's
  name span measured rgb(0, 82, 110) before, rgb(52, 52, 52) after; the open app stays rgb(0, 82, 110).
