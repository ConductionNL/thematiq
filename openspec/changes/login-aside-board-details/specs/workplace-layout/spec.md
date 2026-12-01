## ADDED Requirements

### Requirement: The Login Panel Starts Under The Band On Its Own Ground
The login aside MUST start `--thematiq-login-band-height` (default 0) below the window top and MUST
carry `--thematiq-login-aside-ground` (default `--color-primary-element-light`) as its background
colour under its gradient.

#### Scenario: A set with a 6px band
- GIVEN a set that sets `--thematiq-login-band-height` to 6px
- WHEN the login page is drawn at 1440px with an aside
- THEN the aside MUST start at y=6
- AND a set that sets nothing MUST keep the aside at y=0

### Requirement: The Login Panel May Show A Named Watermark
Without a shipped `<set>-emblem-grey.svg`, the panel's watermark MUST read
`--thematiq-login-aside-watermark`, centred in its square.

#### Scenario: The theming logo as the watermark
- GIVEN a set that names `var(--image-logo)` as the panel watermark
- WHEN the login page is drawn with an aside
- THEN the logo MUST be drawn centred in the 520px square at the set's watermark opacity

### Requirement: The Device Login Sits In The Footer Of The Two-column Page
With an aside, the login page MUST show the device login as a link at the top of the footer that
presses Nextcloud's device login button, and MUST hide that button in the card. Without an aside
the card's button MUST stay and the footer link MUST NOT show.

#### Scenario: Pressing the footer link
- GIVEN a login card with a device login
- WHEN the reader presses "Inloggen met een apparaat" in the footer
- THEN Nextcloud's device login button MUST be pressed

### Requirement: A Footer Link Without A Hint Closes The Footer Line
When the login copy has a footer line and a footer link but no footer hint, the link MUST follow the
footer line after " · ", in the same paragraph.

#### Scenario: KVK's footer
- GIVEN footer "KVK · werkplek op Nextcloud" and link "Storing en onderhoud" to `/status.php`
- WHEN the login page is drawn
- THEN the footer line MUST read "KVK · werkplek op Nextcloud · Storing en onderhoud"

### Requirement: A Set May Untick Remember Me By Default
The login copy key `remember_default` MUST accept only `on` and `off`. With `off`, the login page
MUST untick Remember me once when the form first shows it ticked, and MUST NOT untick it again.

#### Scenario: KVK's form
- GIVEN the kvk set with `remember_default: off`
- WHEN the login form is shown
- THEN Remember me MUST be unticked
- AND a reader who ticks it MUST keep it ticked
