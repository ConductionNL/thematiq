# Design

Same mechanism as the frankendesk set's widget block (`css/token-overrides/frankendesk.css`): set-only overrides on the
library's class names, with an id in the selector to outrank the component-scoped rules injected after the sheet.
`!important` matches the frankendesk block, because a widget's `styleConfig` writes inline styles.

A set option in the `layout` block was considered (a "widget card" toggle). Rejected for now: no second set asks for this
card, and the layout block is about chrome (navigation width, header), not about content cards.
