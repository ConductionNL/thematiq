# Design

The note is nextcloud-vue's `CnStatWidget` second caption line (`.cn-stat-widget__note`), coloured by
`.cn-kpi-card__label--error`. The rule matches both classes inside `#launchpad-app`, so it outranks the library rule
and touches nothing else. No new option: the zuiddrecht board draws the same note in its own accent ink (#a30000),
which is already its error colour, so only the baarn set needs the rule.
