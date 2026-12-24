# Proposal: menu-app-titles

## Why

Board conduction/Shell labels the launchpad pin in the top bar "Vandaag". thematiq could only rename an app through a
section app's `title` in `app_menu.groups`, and declaring groups replaces the grid's list of apps. The conduction demo
wants Nextcloud's own list with one app renamed (ConductionNL/thematiq#3743).

## What changes

- An `app_menu` block (a token set's or the administrator's) may carry `app_titles`: per app id a name, as text or as a
  map of language code to text. It reaches the page as `appTitles`, merged app by app like `app_icons`, the
  administrator's entry winning.
- js/app-menu.js names an app's pin and tile from it when no section app names it.
- The `conduction-new` set names launchpad "Vandaag" (en "Today").

## Impact

A set or administrator value without `app_titles` renders unchanged. A section app's `title` keeps priority.
