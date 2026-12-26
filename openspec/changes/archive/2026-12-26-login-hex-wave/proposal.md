# Login hex wave

## Why
Ruben approved the animated sign-in design on 16 Dec 2026 (design-system#1553, board `conduction/SignInAnimated`): a hex grid over the whole login page, with fronts of light that beat out from the Conduction emblem in one grid cell, and the form in a white well. The grid is one shared element: nextcloud-vue ships it as `CnHexWaveBackground` plus a framework-free `mountHexWave` (nextcloud-vue#3600). This change lets a token set draw it behind its login page.

## What changes
- A set's `login` block may carry `hex_wave: {origin_x, origin_y, cell, emblem, enabled}` (`LoginHexWave`). The administrator's login override can carry `hex_wave: {enabled: false}` to switch it off.
- `LoginCopyService` passes it as `hexWave` in the `thematiq/login-copy` initial state and loads `js/vendor/loginHexWave.js` only then, and only when the bundle is built.
- `src/loginHexWave.js` (webpack, `npm run build:login-hexwave`) draws one fixed ground behind the page and calls nextcloud-vue's `mountHexWave` with its stylesheet. Nothing is redrawn here.
- Colours, speed and rhythm are the set's `--cn-hex-wave-*` tokens.
- The white Conduction emblem from the design system, `img/logos/conduction-new-emblem-white.svg`.

- `conduction-new` switches it on: origin (100, 84) with the white emblem, the set's cobalt tokens, a cobalt ground, the form in a 440 px well and the wordmark beside the origin cell. Those rules apply only while the grid is drawn (`:has(> #thematiq-login-hexwave)`), so without the bundle the static sign-in stays.

## Follow-up in this change
- The board's copy gaps (kickers, trust row, heading, the reset link beside the password label).
- Bump the nextcloud-vue pin to the release with nextcloud-vue#3600.
