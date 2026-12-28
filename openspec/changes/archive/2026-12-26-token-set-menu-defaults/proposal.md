# Token set menu defaults

## Why
Office EU and Conduction need their pins, hidden apps and named pins as soon as the set is chosen. Today only the demo seed sets them, with `occ config:app:set thematiq menu.*`, so a fresh instance on the Office EU set shows the generic menu. Ruben, 17 Dec 2026 (build-officeeu-set): "a 'menu' block per set in token-sets.json read between DEFAULTS and the admin's menu.* keys".

## What changes
- A token set's entry in `token-sets.json` may carry a `menu` block with any key of the apps menu settings (`pinned`, `hidden`, `topBarTitles`, `columns`, ...).
- The menu reads, in order: the shipped values, the active set's `menu` block, the administrator's `menu.*` app values, then the person's own keys under the personal policy. The administrator still wins over the set, and a person still wins where the policy lets them.
- Each value of the block passes the same rule as an administrator's value. An unknown key or a value outside its rule is left out, so the shipped value stands.
- The admin page shows the set's values as the base, and Reset to default returns to them.
- `officeeu` carries pins launchpad, files, office, calendar, mail; hidden dashboard, photos, activity, openregister; named pins. `conduction-new` carries pins launchpad, files, dossiq, pipelinq, calendar; hidden dashboard; named pins. These match the workspace-demo seeds, which can drop their `occ` lines once a release carries this.
- Not in this change: external apps in a set block (an external app needs an address per instance) and team groups (`app_menu.groups` stays null for officeeu, coordinator DECIDED 18 Dec 09:18Z).

## Impact
lib/Service/AppMenuSetDefaults.php (new), lib/Service/AppMenuSettings.php (`base()`), lib/Controller/AppMenuSettingsController.php (base in the admin payload and reset), token-sets.json (two sets), tests/Unit/Service/AppMenuSetDefaultsTest.php. Every set without a `menu` block behaves as before.
