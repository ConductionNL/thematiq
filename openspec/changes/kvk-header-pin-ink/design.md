# Design: the kvk pins' ink and the bar's end spacing

- The ink is named by the set's own token, not by `--color-main-text`, because the bar's component scope
  maps the main text to the header colour (petrol) for every set; changing that scope would move every set.
- `!important` and `:not(#x):not(#y)` as the set's other header text rules, since NL Design's header text
  rule paints links in the header colour.
- Spacing: kvk's `.header-end` rule already exists (scoped to `:has(.thematiq-quick-add--labelled)`, which
  only kvk asks for); the gap and the field's end margin go into it.
