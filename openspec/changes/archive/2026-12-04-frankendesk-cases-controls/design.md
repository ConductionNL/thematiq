# Design
The board look (nextcloud-vue css/look-board-index.css) draws the chips at (0,3,0); the set prefixes
`#app-content-vue` and uses !important where the La Suite/nldesign button tokens set radius and weight with
!important. The joined edge is margin-left -1px, the chosen one raised with z-index so its violet edge shows on
both sides. Counts are hidden because the board draws none; the count still reaches assistive tech through the
list itself.
