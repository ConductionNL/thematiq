# Design
One rule in `css/token-overrides/baarn.css` section 11: `:root #launchpad-app .cn-files-widget--compact .cn-files-widget__row-icon { width: 18px; height: 18px; }`. The ids outweigh the component's scoped base rule (`.cn-files-widget__row-icon` 24px). The text then starts 26px after the icon's left edge, as on the board (18px icon and the 8px gap).
