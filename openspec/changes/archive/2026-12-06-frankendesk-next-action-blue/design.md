# Design
Override the token on the button (it inherits to the spans the system rule colours) instead of fighting the !important
rule with a longer selector. The host's `--cn-next-action-color` stays the source of the colour.
