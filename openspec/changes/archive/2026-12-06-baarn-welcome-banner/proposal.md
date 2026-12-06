# Baarn: the welcome banner's text as board LpToday

## Why
compdiff zuiddrecht-baarn 20261205-1910, LpToday "Good morning, Pieter": the board centres the kicker, greeting and
line in the deep-blue panel on an 18px 20px inset, the greeting bold white 24px. Live drew it bottom-aligned on a
16px 24px inset (inset 25 vs 21), and the baarn section 6 rule that sets every header title light in the blue also
reached the greeting, which drew 30px at 300 (header title row absent, structure differs).

## What changes
Section 7 of css/token-overrides/baarn.css, launchpad banner only: content centred, 18px 20px, 6px gap; kicker 13px;
greeting 24px 700 on 1.2 in the primary element text colour; line 14px on 1.4. Other sets are untouched.
