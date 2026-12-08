# La Frankendesk: the case type as a grey chip

## Why
compdiff frankendesk 20261205-1255, DqCase: the case type pill "Onboarding organisatie" is drawn in the info tone
(rgb(217,236,247) under rgb(0,102,172), 13px 600); board DqCase draws it as a grey chip (rgb(229,229,229) under
rgb(58,58,58), 12px 500, 22px high).

## What changes
In `css/token-overrides/frankendesk.css` only: the board-look detail header's type pill takes the set's chip grey and
chip text, 12px 500, 22px high, 10px sides. No other set loads the file; the status pill is untouched.
