# Tasks: no vendor autoload at runtime

## 1. Spec
- [x] 1.1 Proposal, design and the vendor-isolation spec.

## 2. Code
- [x] 2.1 `AppInfo\OwnClassAutoloader`: PSR-4 for `OCA\Thematiq\` over `lib/`, idempotent.
- [x] 2.2 `Application::register()` uses it instead of including `vendor/autoload.php`.

## 3. Tests
- [x] 3.1 `ApplicationTest`: a fixture vendor autoloader declaring a global function and class is never loaded.
- [x] 3.2 `VendorIsolationTest`: no vendor include under `lib/` or `appinfo/`, no runtime `require`.
