# Design: personal policy for the apps menu

## Storage
App value `thematiq` / `menu.personalPolicy`, JSON object `{<personal key>: <policy>}`. Keys MUST be personal keys
(`AppMenuSettings::PERSONAL`); policies MUST be `free` or `fixed`, and `additive` only for `pinned`, `hidden` and
`externalApps`. A missing key is `free`. An unknown key or value refuses the whole save (400 naming it, as other menu
settings). A stored value that no longer passes is read as `free` for that key. `free` entries are not stored, so the
stored object holds only the keys that differ from the default.

The policy lives in a new class `AppMenuPolicy` (read, check, store), used by `AppMenuSettings`.

## Effective settings (read path)
For each personal key, given the administrator's value A (or the shipped one) and the person's stored value P:
| policy | `order`, switches | `pinned` | `hidden` | `externalApps` |
| --- | --- | --- | --- | --- |
| free | P if set, else A | P if set, else A | P if set, else A | A then P (as today) |
| fixed | A | A | A | A only |
| additive | n/a | A, then P minus A, at most 5 in total | A union P | A then P |

The person's stored values are never deleted by a policy: switching a key back to `free` restores them.

## Write path (decision: additive strips, fixed refuses)
- `saveOverrides` with a fixed key (a value or null) refuses the whole save with 400 naming the key. The dialog never
  sends a fixed key, so a refusal only meets a stale page or a hand-made request; refusing tells it plainly.
- An additive save keeps only the person's own entries: the dialog shows the full list with the administrator's
  entries locked and sends it whole, so the server strips the administrator's entries instead of refusing. Nothing the
  person sends can remove an administrator's entry, because the read path always puts them back.
  For `pinned` the person's own entries are cut so that administrator's plus own stay at most 5.
- `POST /app-menu/pins` (drag to pin) follows the same rule: 403 `{error: 'fixed'}` when `pinned` is fixed; with
  additive the administrator's pins are stripped and the answer carries the effective pins.
- `POST /app-menu/order` answers 403 `{error: 'fixed'}` when `order` is fixed.

## API
- `GET /app-menu/settings` adds `policy` (the full map, every personal key, `free` filled in) for everyone and
  `adminValues` (the administrator's values of the personal keys) so the dialog can lock the administrator's entries.
- `POST /app-menu/defaults` accepts `personalPolicy` next to the other keys; it is checked with the rest and stored
  in `menu.personalPolicy`. `null` restores every key to `free`.
- `DELETE /app-menu/defaults` also removes `menu.personalPolicy`.

## Audit
A changed policy is logged through the theming audit trail as `toggle_changed` with key `menu.personalPolicy`, old
and new JSON, as the setup's menu defaults are.

## Seeding
- Configuration bundle: `appMenu.personalPolicy` (export and import, checked by the same rule; a bad value is a bundle
  error).
<<<<<<< HEAD
- Token set layout block: not carried. Who may change the menu is governance, not theming; a set switch must not
  silently change what people may do. An install seeds the policy with occ or a bundle instead.
=======
- Token set layout block: `layout.menuPersonalPolicy` is applied once by the setup wizard when the set is chosen,
  like the other layout defaults; an explicit administrator choice wins.
>>>>>>> origin/development
- occ: `occ config:app:set thematiq menu.personalPolicy --value='{"pinned":"additive"}'` works as is; the read path
  ignores anything that does not pass.

## UI
- Admin layout panel and the admin scope of the Menu settings dialog: per personal key a three-way choice
  "Gebruikers mogen dit aanpassen" / "Alleen toevoegen" (lists only) / "Vast".
- Person scope: a fixed key is shown disabled with "Ingesteld door de beheerder"; an additive list shows the
  administrator's entries first, locked, with the same note.

## Alternatives considered
- Refusing an additive save that leaves out an administrator's entry: rejected, the dialog sends whole lists and
  would need to know which entries to leave out; stripping is idempotent and cannot lose anything.
- Deleting a person's values when a key becomes fixed: rejected, switching back must restore them.
