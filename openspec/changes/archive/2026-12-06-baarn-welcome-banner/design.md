# Design
CnHeaderWidget puts the flex column, padding and gap on `.cn-header-widget__content` as inline style, so the rules
target that element with `!important`. The title selector (`:root #launchpad-app .launchpad-widget--banner
.cn-header-widget .cn-header-widget__title`, 1-4-0) outranks section 6's `:is()` rule (1-3-0). Scoped to the baarn set
file; Zuiddrecht and the other sets keep launchpad's banner.
