# Design: kvk-widget-css-vars

`border`, `border-top`, `border-radius` and the title `font-size` in the kvk
widget block become `var(--cn-widget-<x>, <current value>)`. The properties
are set inline on `.cn-widget-wrapper` by nextcloud-vue's
`styleConfig.cssVars`; an inline custom property is inherited by the
`!important` declaration's `var()`, so the set keeps its specificity.
