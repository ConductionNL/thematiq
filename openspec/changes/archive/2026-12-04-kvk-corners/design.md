## Measurement

Computed `border-radius` of every visible box on the fourteen built kvk boards
(design-system `preview/screens/boards/kvk-*.html?ds=kvk`, Chromium, 1440 wide):

| Kind | Board | Before (KvK demo, compare-report 1 Dec 06:30) |
|---|---|---|
| Buttons, inputs, selects | 4px | 8px in the board look, 4px elsewhere |
| Chips, count badges, avatars | round | round |
| Cards (`.k-card` sections), quick tiles, app menu tiles | 8px, 1px `#d9d9d9` | 12 to 16px |
| App menu modal | 8px | 6px (1.5 x the control radius) |
| Dashboard widgets, KPI tiles | 0, 4px top line | 12 to 16px |
| Detail header card (case, company, contact moment) | 0, 4px top line | 12px |
| App navigation, its entries | 0 | 300px in an 8px-inset rounded frame, 4px entries |
| Content area | flush, 0 | 8px inset, 16px corners |

## Decisions

1. **The set's override file, not a new layout option.** The corners are a property of the house
   style, like its colours, and the override file is where a set already says what tokens cannot
   (Zuiddrecht draws its 12px cards and flush page there). A shared `shape` option would touch every
   set's cascade; this touches only KVK's.
2. **Variables, never component rules, where a variable exists.** Nextcloud's container radii go
   through thematiq's settable theme variables (`--nldesign-nc-*`), which re-declare them under
   `body`; the board look's radii are declared on `.cn-look-board` by the library, so the set
   re-declares them one step more specific (`body .cn-look-board`). The library declares
   `--cn-kpi-radius` on `:root`, so the set says it on `body`.
3. **Widgets: the widget style's rule.** `CnWidgetWrapper` draws its corner from
   `--border-radius-large`, the same radius the 8px detail cards need, so a variable cannot tell a
   dashboard widget from a card. The widget style (#2413, lane KD) already squares every widget card
   in the content area with its 4px top line, so this change adds no rule of its own.
4. **The top line is not a corner.** The boards' 4px orange line on widgets and header cards is the
   widget style; lanes KD and DQ own it.
