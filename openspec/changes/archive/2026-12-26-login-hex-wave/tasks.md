# Tasks

- [x] 1. `LoginHexWave::fromSource` reads and validates the `hex_wave` block
- [x] 2. `LoginCopyService` passes `hexWave` and loads the bundle only when there is a block and a bundle
- [x] 3. `src/loginHexWave.js` + `webpack.login-hexwave.config.js` draw the grid behind the page with nextcloud-vue's `mountHexWave`
- [x] 4. Unit tests (PHPUnit, Vitest)
- [x] 5. Bump `@conduction/nextcloud-vue` to 2.312.0-dev.139, the release with `src/utils/hexWave.js` (nextcloud-vue#3600)
- [x] 6. `conduction-new`: `hex_wave` block (origin 100, 84, white emblem), `--cn-hex-wave-*` from the set's cobalt tokens, cobalt ground, the form in a 440 px well, the wordmark beside the origin cell (only while the grid is drawn; the static sign-in stays without the bundle)
- [x] 7. The board's copy: "Werkplek · Conduction" kicker, the brand column around the middle with the trust row, the "Inloggen" kicker and "Log in op je werkplek"
- [x] 8. The board's 390 px origin (48, 52): `origin_x_narrow` / `origin_y_narrow` under 720px
- [x] 9. "Wachtwoord vergeten?" beside the password label: copy key `reset_place: beside_password`, drawn by js/login-copy.js, set on `conduction-new`
- [x] 10. IBM Plex Mono for the kickers
  - 24 Dec 2026: already shipped. The set's design system nldesign links `systems/nldesign/fonts`, which serves IBM Plex Mono 400 and 500 (`@fontsource/ibm-plex-mono` 5.3.0, scripts/build-fonts.js); the kicker asks for 500. Pinned by `tests/vitest/loginHexWaveKickerFont.spec.js`.
