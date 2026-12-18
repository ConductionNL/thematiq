# Design

The exclusion is the existing mechanism for a link drawn as a button: a `:not(:where(...))` term in
each body-link colour and underline rule (zero added specificity), plus the class in the
`text-decoration: none !important` list for every state. The badge is identified by its stable
library class, so no set and no page needs configuration. High contrast follows the same list, as
it does for the other button-like links: the badge has its ring and fill to mark it.
