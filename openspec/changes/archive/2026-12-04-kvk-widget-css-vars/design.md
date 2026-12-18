# Design: kvk-widget-css-vars

- `border-top: var(--cn-widget-accent-width, 4px) solid var(--cn-widget-accent-color, <highlight>)`.
- `border-radius: var(--cn-widget-radius, 0)`; title `font-size: var(--cn-widget-title-size, 20px)`.
- CnWidgetWrapper sets the properties inline on the wrapper, so the wrapper's own border and
  its title (a descendant) both see them. The theme names the properties; the library only
  validates the `--cn-widget-` prefix.
