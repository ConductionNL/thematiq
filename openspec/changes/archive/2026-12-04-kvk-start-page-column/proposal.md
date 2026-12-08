# The kvk set lays out a launchpad start page as the boards do

## Why

Ruben (1 Dec 2026, BUILD-BRIEF "Pixel-perfect rule", lane KD2): the registratie start page must match board kvk/LpStart.
compdiff at kvk-demo cb913df (launchpad 812bbd4, ds=kvk) flagged every card's width: the board centres the page in a
1280px column with 32px side padding (cards from x 112 to 1328 at 1440) and 20px between cards; the page ran the grid
across the full width (x 36 to 1404) with 16px between cards. The greeting title measured 28px Roboto in the text
colour against the board's 40px heading face in petrol, its line under it 15px 400 against 17px 300.

## What changes

- `css/token-overrides/kvk.css` (loaded only while the kvk set is active) gets a start page block on launchpad's
  own class names: the dashboard container is a column of at most 1280px, centred, 32px in from its sides (22px of
  padding plus the 10px item margin); the grid's item margins are 10px, so 20px lies between two cards.
- The greeting of `CnHeaderWidget` takes the set's heading face and heading colour at 40px/48px, its line 17px 300.

Generic: launchpad and the library are untouched; Zuiddrecht and every other set keep their start pages exactly.
