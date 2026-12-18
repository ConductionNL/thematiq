# The frankendesk record-list pills as board LpToday

## Why
compdiff frankendesk 20261205-0719, board LpToday, card "Mijn zaken": the status pill draws 21px tall, 13px at 600, in
the purple tone (#e8e6f6 / #4a3f8f). The board's pill is 12px at 500 on a 2px 10px pad, 18px tall, with work in
progress in the soft blue with blue text (#e3e3fd / #000091), a deadline in the soft red (#fee9e9 / #c9191e) and
waiting in the chip grey.

## What changes
In `css/token-overrides/frankendesk.css` only: inside a `.cn-status-list` (launchpad's record cards) the status badge
is 12px 500, 2px 10px, radius 9px, a normal line; the purple tone reads the set's soft blue and link blue, the error
tone the set's accent tint and text, the neutral tone the chip grey. Tables and record pages keep the board look's
21px tag. No other set loads this file, so kvk, zuiddrecht and the rest are unchanged.
