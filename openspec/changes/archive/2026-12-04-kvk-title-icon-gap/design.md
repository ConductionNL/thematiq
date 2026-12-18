# Design
The gap belongs to the header row (`.cn-widget-wrapper__header-left`), selected with
`:has(> .cn-widget-wrapper__title-icon:first-child)` under `#app-content-vue`, which outranks the library's scoped
`.cn-widget-wrapper--nc-dashboard .cn-widget-wrapper__header-left { gap: 16px }`. Board: 1px border + 22px header
padding + 32px tile + 10px = 65px to the title.
