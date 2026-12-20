# vendor-isolation Specification

## Purpose
thematiq never loads third-party code from its own vendor directory at runtime, so its development dependencies cannot collide with another app's (enabling Mail next to thematiq must not fatal).

## Requirements

### Requirement: thematiq never loads third-party code from its vendor directory at runtime

The app MUST NOT include its `vendor/autoload.php` or any other file under `vendor/` while
Nextcloud runs. Its own classes MUST resolve through a loader limited to the `OCA\Thematiq\`
prefix over `lib/`. A runtime composer dependency MUST be scoped under an app prefix before it is
loaded.

#### Scenario: a dev install runs next to Mail
@e2e exclude covered by tests/Unit/AppInfo/ApplicationTest.php::testRegisterNeverLoadsVendorCode and tests/Unit/AppInfo/VendorIsolationTest.php::testNoRuntimeFileIncludesVendor (phpunit)
- GIVEN a thematiq checkout where `composer install` put `amphp/amp` in `vendor/`
- WHEN thematiq and Mail are both enabled
- THEN no function or class from thematiq's `vendor/` is declared
- AND Mail loads its own `Amp\delay()` without a redeclaration error

#### Scenario: thematiq classes resolve from another app
@e2e exclude covered by tests/Unit/AppInfo/ApplicationTest.php::testRegisterNeverLoadsVendorCode and tests/Unit/AppInfo/VendorIsolationTest.php::testLoaderMapsOnlyTheAppPrefix (phpunit)
- GIVEN thematiq has registered
- WHEN another app's dispatcher constructs `OCA\Thematiq\Listener\ShareableConfigTypeListener`
- THEN the class resolves from thematiq's `lib/`

#### Scenario: a runtime dependency is added unscoped
@e2e exclude covered by tests/Unit/AppInfo/VendorIsolationTest.php::testComposerHasNoUnscopedRuntimeDependency (phpunit)
- GIVEN `composer.json` `require` names a package
- WHEN the unit suite runs
- THEN `VendorIsolationTest` fails and names the package
