# Design
Two rules in `css/token-overrides/baarn.css` section 11:
- `:root #launchpad-app .cn-widget-wrapper--nc-dashboard:has(> .cn-widget-wrapper__content .cn-files-widget--compact) > .cn-widget-wrapper__header { border-bottom: none !important; }` outweighs launchpad's `.cn-look-board .launchpad-container ... > .cn-widget-wrapper__header` list-head rule, only for a compact files card.
- `:root #launchpad-app .cn-files-widget--compact { margin-top: -4px; }` closes the 4px the header leaves beyond the board's 8px gap.
Together with the 18px icon box (baarn-team-files-icon, 1.5px) the gap below the title goes from 28 to 21.5. Other launchpad files lists (full layout) keep the rule.
