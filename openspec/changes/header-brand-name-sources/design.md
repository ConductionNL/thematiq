# Design: where the brand's name comes from

- Opt-in per set through a custom property on the host, read once with the same computed style as
  `--thematiq-brand-caption`; no admin setting, it is a look of the set.
- The page's own name is a plain attribute on `<html>`, not a thematiq API: an app needs no dependency on
  thematiq, and without thematiq the attribute does nothing. A MutationObserver on the root's attribute
  (filtered to `data-brand-name`) renames the block when a single page app changes route.
- The menu's title comes from the initial state the apps menu already reads; no new request.
- Text only (textContent); the link keeps the navigation entry's href.
