---
kind: code
---

## Why

Board kvk/SignIn (Ruben, 1 December 2026, item 8 of the KvK pixel pass) writes its own login copy:
"Inloggen op de werkplek", an intro line for KVK employees, "Inloggen met je KVK-account" on the
SSO button, "of" between SSO and the form, "Onthoud mij op dit apparaat", "Inloggen met een
apparaat" and the footer "KVK · werkplek op Nextcloud". The KVK set carried no `login` block, so the
demo read "Inloggen bij Kamer van Koophandel" and Nextcloud's own labels.

## What changes

- `token-sets.json`: the kvk set gets a `login` block (Dutch and English) in the existing
  login-copy format (`LoginCopyService::KEYS`). Configuration only: no code changes.
- A unit test pins the shipped copy; the CSS injection golden, which embeds the set's manifest
  entry, is re-recorded.

The two-column page with the side panel (figures and the "Werkplek" block) and the band at the page
top are a separate change.

## Decisions to confirm

- The board's "Storing en onderhoud" link has no address; it is left out (the copy format only
  shows a footer link with a web address or a path here). Add `footer_link_label` and
  `footer_link_url` once KVK names the page.
