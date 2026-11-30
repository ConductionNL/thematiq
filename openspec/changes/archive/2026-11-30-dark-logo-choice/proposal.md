# Dark logo choice

## Why
TqAdminNameColourLogo draws a third card on the Name, colour and logo tab, "Dark version of the logo".
Today the dark mode always shows the set's own dark logo when the set ships one (`img/logos/<set>-dark.*`),
and the light logo otherwise. An administrator cannot say that the light logo reads fine on dark, nor
bring their own dark logo.

## What changes
- A card "Dark version of the logo" under Colours and images with one choice, "Logo on a dark background":
  the logo from the token set (its file named), the same logo as in the light version, or an own file
  (SVG or PNG, at most 2 MB), and Save.
- The choice is an app setting (`dark_logo_mode`: `set`, `same`, `custom`); the own file is kept in the
  app's data and served to everyone, signed in or not, because the login page shows it in dark mode.
- The dark logo layer follows the choice. Without a saved choice nothing changes.

## Impact
- `lib/Service/DarkLogoService.php`, `lib/Controller/DarkLogoController.php`, routes
- `lib/Service/LogoLayerService.php` (dark layer)
- `templates/settings/admin.php`, `js/admin-core-theming-cards.js`, `css/admin-core-theming-cards.css`
- l10n: the card's strings in every locale
