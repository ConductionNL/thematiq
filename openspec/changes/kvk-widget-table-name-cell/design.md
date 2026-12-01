# Design: kvk-widget-table-name-cell

Scoped like the widget table rule of #2449/#2469 (`:has(thead:not(.cn-data-table__hidden-head) th)`), so only a
headed table inside a kvk widget card changes. Written as an override of whatever descendant sets 600, since the
first cell's text can be the renderer's or a link's.
