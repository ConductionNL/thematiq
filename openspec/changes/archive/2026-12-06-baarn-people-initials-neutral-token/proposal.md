# Proposal: baarn people initials as an opt-in neutral token

## Why
Section 12 (thematiq#3021) set every launchpad people widget's initials to the light grey with the ink. Board LpToday
"Find a colleague by expertise" wants that, but board LpDepartment "Colleagues" draws its initials in the light blue
with the blue, and compdiff run 47584340380 flagged four badges there (LpDepartment medium 5 to 9).

## What changes
Section 12 now only defines `--cn-people-initials-neutral-bg` / `-fg` (light grey, ink) on `#launchpad-app`. A placement
opts in by reading the token with its own fallback (launchpad#3589: the zuiddrecht expertise placements); every other
placement keeps its own colours. Other sets define no token, so nothing changes there.
