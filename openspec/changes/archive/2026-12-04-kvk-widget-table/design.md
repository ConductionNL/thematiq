# Design: kvk-widget-table

| part | board (`.k-th` / `.k-td`) | kvk.css |
| --- | --- | --- |
| head | 13px 500 #757575, 10px 14px, 1px #d9d9d9 bottom, white | `--kvk-basis-color-default-color-subtle`, `-border-subtle`, `--color-main-background` |
| cell | 15px, 12px 14px, 1px #efefef bottom, top aligned | `--kvk-basis-color-default-bg-subtle` |

Scoped to `#app-content-vue .cn-widget-wrapper .cn-data-table`, `!important` on the head
because the looks style header cells with more specific selectors.
