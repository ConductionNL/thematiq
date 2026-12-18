# Design: the number on the bell

- Opt-in per set through a custom property read with getComputedStyle, the same seam as
  `--thematiq-quick-add-labelled` (js/header-create.js). No admin setting: it is a look of the set.
- The number follows Nextcloud's dot instead of polling: a MutationObserver on `#header` asks again
  when the dot appears and drops the number when it goes. The notifications app polls already; this adds
  one request per change of the dot. A change of the count while the dot stays (3 -> 4) is picked up the
  next time the dot is redrawn; acceptable for a badge.
- The text is CSS generated content (`attr()`), so no markup of the notifications app is replaced and
  the button keeps its own accessible name.
- Failure or no notifications app: no attribute, the plain dot stays.
