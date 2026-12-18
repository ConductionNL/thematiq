---
kind: code
---

## Why

With thematiq enabled, enabling the Mail app fatals:

    Cannot redeclare function Amp\delay() (previously declared in
    custom_apps/thematiq/vendor/amphp/amp/src/functions.php:64)
    in custom_apps/mail/vendor/amphp/amp/lib/functions.php

`Application::register()` included thematiq's own `vendor/autoload.php` on every request. The app
has no runtime composer dependency (`require` names only `php`), so everything in `vendor/` is a
development tool: `amphp/amp` arrives through `vimeo/psalm`, and its `functions.php` is a composer
`files` autoload that declares global functions the moment the autoloader is included. Any install
where someone ran a plain `composer install` (every dev and demo instance) therefore put a second
copy of third-party globals in the process, and the first app to load its own copy loses.

## What changes

- `Application::register()` no longer includes `vendor/autoload.php`. It registers a PSR-4 loader
  for `OCA\Thematiq\` over the app's own `lib/` only (`AppInfo\OwnClassAutoloader`), which keeps
  the reason the include existed (thematiq classes resolvable from another app's dispatcher) and
  can never load third-party code.
- A unit test proves it: with a fixture `vendor/autoload.php` that declares a global function and a
  class, `register()` leaves both undeclared, and an `OCA\Thematiq\` class still resolves.
- A guard test fails when anything under `lib/` or `appinfo/` includes a `vendor/` autoloader, and
  when `composer.json` gains a runtime `require` beyond `php` and `ext-*` (that would need
  scoping, see design).

Generic: nothing here is specific to Mail or amphp. Any app shipping the same third-party globals
can now run next to thematiq.

## Capabilities

### New capabilities
- `vendor-isolation`: thematiq never loads third-party code from its `vendor/` at runtime.

## Impact

`lib/AppInfo/Application.php`, new `lib/AppInfo/OwnClassAutoloader.php`, tests under
`tests/Unit/AppInfo/`. No configuration, no migration.
