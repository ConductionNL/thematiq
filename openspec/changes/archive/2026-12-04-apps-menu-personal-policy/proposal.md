# Proposal: the administrator decides what people may change in their apps menu

## Why
Today an administrator sets defaults for the apps menu (`menu.<key>` app values) and every person may override the
personal keys (`order`, `pinned`, `hidden`, `externalApps`, `showCreateButton`, `showCreateRow`, `showContactsMenu`).
Nobody can keep a pin in place: a person can always unpin or hide what the administrator set. Organisations that run a
workplace for many people want some apps always there (the intranet, the case app, mail, the calendar) while still
letting people pin and hide their own.

## What changes
- A new administrator setting `menu.personalPolicy`: per personal key a policy.
  - `free` (the default for every key): the person may change it, as today.
  - `fixed`: the administrator's value applies to everyone; a person's stored value is ignored (not deleted).
  - `additive` (only `pinned`, `hidden`, `externalApps`): a person adds their own entries but cannot remove or
    reorder the administrator's.
- The server enforces it: the effective settings are resolved with the policy, a save of a fixed key is refused, an
  additive save keeps only the person's own entries. The pins and order endpoints follow the same rule.
- The admin menu settings offer, per key, "Gebruikers mogen dit aanpassen / alleen toevoegen / vast"; a person's menu
  settings show a fixed key read-only ("ingesteld door de beheerder") and an additive list with the administrator's
  entries locked.
- The policy can be seeded: the configuration bundle carries it, and a token set's layout block can carry a default.
- Changing the policy is audited like the other menu settings.

## Generic
Nothing in this change is named after an organisation. Every install starts with every key `free`, so existing
installs (Zuiddrecht among them) are unchanged. An organisation configures it, for example
`{"pinned":"additive","hidden":"additive"}`.

## Delivery
Small PRs: (a) this spec, (b) server policy and API, (c) admin and personal UI, (d) seed and bundle support.

## Impact
thematiq only: `AppMenuSettings` and a new `AppMenuPolicy`, the settings, pins and order controllers, the menu
settings dialog and the admin layout panel, the configuration bundle.
