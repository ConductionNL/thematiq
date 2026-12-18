# Design
Two existing nextcloud-vue variables, scoped to `#launchpad-app .cn-people-widget` in the baarn override file. A placement's styleConfig.cssVars are set inline on the widget wrapper (an ancestor), so a declaration on the widget element takes precedence by inheritance. Every other set keeps the placement's value.
