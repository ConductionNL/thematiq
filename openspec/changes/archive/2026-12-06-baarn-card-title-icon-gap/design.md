# Design
The same shape as the kvk set's title-icon rule: the gap lives on the header row (`:has(> title-icon:first-child)`), so
the icon's library margin is dropped instead of added to. Scoped to `#launchpad-app` and the baarn set file, so
zuiddrecht and the other sets do not change.
