# Design
The variables are declared on `#app-content-vue .cn-look-board`, not on `:root`, because the dark scheme
redefines the workplace tokens on `body`; a variable computed on `:root` would keep the light value.
Tab values come from the board's `.f-tab` (15px, #3a3a3a, current #000091 700 with a 2px indicator, count
pills #e5e5e5 / #e3e3fd) and `.f-seg` (36px, 14px 500, 1px #3a3a3a edge, pressed #000091 with white words).
