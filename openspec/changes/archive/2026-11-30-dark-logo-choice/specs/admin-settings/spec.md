## ADDED Requirements

### Requirement: The dark version of the logo is a choice (REQ-ASET-109)
The Name, colour and logo tab MUST show the card **Dark version of the logo** of TqAdminNameColourLogo under
Colours and images, with one choice, "Logo on a dark background": the logo from the token set (naming its file),
the same logo as in the light version, or an own file, SVG or PNG of at most 2 MB, and Save. The dark mode MUST
show the chosen logo: the set's dark logo, the light logo, or the own file. Without a saved choice the dark mode
MUST behave as before (the set's dark logo when it ships one). An admin's brand logo MUST still win in both modes.
The own file MUST be readable without signing in, because the login page shows it, and MUST be served as an image
that runs no script. An SVG with script or other active content, a file of another type and a file over 2 MB MUST
be refused with the reason.

#### Scenario: The card pairs with its board
@e2e exclude measured with compdiff against TqAdminNameColourLogo
- GIVEN the seeded instance of tests/compdiff/seed.sh
- WHEN compdiff measures the TqAdminNameColourLogo row of tests/compdiff/admin-boards.tsv
- THEN the card Dark version of the logo MUST pair with its board

#### Scenario: Same logo in dark mode
- GIVEN a set that ships a dark logo
- WHEN an administrator chooses "The same logo as in the light version" and presses Save
- THEN the dark mode MUST show the light logo

#### Scenario: Own file
- GIVEN an administrator on the tab
- WHEN they choose "Your own file", pick a PNG of 40 KB and press Save
- THEN the dark mode MUST show that file, also on the login page
- AND an SVG with a script element MUST be refused with "Upload an SVG or PNG; an SVG may not contain script."
