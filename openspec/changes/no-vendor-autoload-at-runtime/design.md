# Design: no vendor autoload at runtime

## Options considered

1. **Scope vendor with php-scoper or Mozart.** Fleet apps with real runtime dependencies (for
   example OpenRegister) need that. thematiq has none: every package is `require-dev`. Scoping dev
   tools adds a build step for code that must never run in Nextcloud at all.
2. **Release with `--no-dev` only.** The release package may already omit dev packages, but dev and
   demo instances are git checkouts with a plain `composer install`, and those are exactly where the
   clash hit. Packaging alone does not fix it.
3. **Stop including `vendor/autoload.php` (chosen).** The include existed so thematiq classes resolve
   process-wide. A PSR-4 loader for `OCA\Thematiq\` over `lib/` does that and nothing else.

## Guard

`VendorIsolationTest` reads `composer.json`: if `require` ever names a package, the test fails with
the instruction to scope it (php-scoper prefix) before loading it, so a runtime dependency cannot
slip back in through a plain include.

## How to check with Mail enabled

    occ app:enable thematiq && occ app:enable mail
    occ app:list | grep -E 'thematiq|mail'    # both enabled, no fatal in nextcloud.log
    php -r 'require "lib/base.php";' && curl -s -o /dev/null -w '%{http_code}' https://<host>/apps/mail/

On a dev checkout with `vendor/` present, before this change the enable step fatals with
`Cannot redeclare function Amp\delay()`.
