# Proposal: core-theming-name

## Why
Applying a token set to Nextcloud's theme (the `--sync-core` path: `occ thematiq:theme:set --sync-core`, the settings page, a planned switch, and the catch-up job behind `core_theming_follows_set`) writes the primary colour, the background and the logo, but never Nextcloud's name. A municipality's set therefore leaves "Nextcloud" in the header, the page title and every widget that greets with the instance name. Measured on the Zuiddrecht demo tenant: the example set writes `token_set` = `zuiddrecht` and `core_theming_follows_set` = 1, the catch-up job applies the colours and the logo, and the name stays "Nextcloud". `occ thematiq:theme:set zuiddrecht --sync-core` has the same gap: the set carries no name and the sync has no name to write.

## What changes
- A set's `theming` block MAY carry `name`, the organisation name Nextcloud shows (core theming `name`, at most 250 characters, Nextcloud's own limit).
- The sync writes it with the colours and the logo, and remembers that it did (`synced_name`), the same way it remembers the image slots it filled.
- A later set without a name, or a switch to Nextcloud's own set, gives back only a name thematiq wrote; a name an administrator typed in Nextcloud's theming panel stays.
- Saving a theme with Nextcloud's branding captures the name too, so a restored snapshot brings it back.
- The `zuiddrecht` set carries `name` = `Gemeente Zuiddrecht`.

## Impact
- `lib/Service/ScheduledCoreThemingSync.php`, `lib/Service/ThemingService.php`, `lib/Service/BrandingCaptureService.php`, `token-sets.json` (and its compiled copy).
- No new route, no settings page change. A set without `name` behaves as before.
- An instance that already synced the active set before this change gets the name on its next switch (or once `core_theming_synced_set` is cleared); a rebuilt tenant gets it from the catch-up job.
