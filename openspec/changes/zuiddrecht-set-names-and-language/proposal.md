# A synced set gets the name it declares

## Why
The Zuiddrecht set declares the theming name "Gemeente Zuiddrecht", and the tenant follows the set, yet on the live tenant (1 January 2027) Nextcloud still says "Nextcloud". The catch-up (core-theming-catch-up) applies a set only when the set it last synced differs from the active one. A tenant that synced the set before sets could name Nextcloud (core-theming-name) has the right set recorded and never gets the name. The language half of thematiq#4707 is OpenRegister's (the example set's own file).

## What changes
- `ScheduledCoreThemingSync::nameBehind()` says whether a set declares a name that was not written into Nextcloud yet (compared with the recorded synced name).
- The catch-up applies the active set again when it is behind in its name, once: the write records the name, so the next run finds nothing to do.

## Out of scope
Any change to which sets declare a name, or to the switch path, which already writes the name.
