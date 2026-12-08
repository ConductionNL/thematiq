# App menu: a configured glyph for an external app

## Why
Board kvk/AppMenu draws the four KVK systems (Handelsregister, Mijn KVK, UBO-register, Deponeringen) as petrol
outline glyphs. External apps can only name an icon from the filled library or an upload, so the menu showed filled
icons (report 20261202-0756).

## What changes
- `app_menu.app_icons` (app-menu-app-icons) also keys an external app by its menu key `external-<id>`; the glyph
  replaces the external app's own icon on its tile and its pin, outlined at its stroke or filled.
- The kvk token set ships the board's four outline glyphs at 1.6.
- kvk.css underlines "Appmenu instellen" at rest, as the board draws the link.

Default unchanged: a set without such keys draws external apps exactly as before.
