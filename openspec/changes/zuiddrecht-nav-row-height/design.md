# Design
Same selector shape as baarn.css section 4 (#2882) and rijkshuisstijl.css: `:root :is(#content, #content-vue)
#app-navigation-vue :is(.app-navigation-list, .app-navigation__body) :is(.app-navigation-entry,
.app-navigation-entry-link)` with `!important` height/min-height, and the wrapper carrying size, weight and radius.
