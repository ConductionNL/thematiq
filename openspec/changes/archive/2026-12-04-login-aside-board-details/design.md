# Design: the sign-in board's details

All measurements from kvk/SignIn at 1440x1020: band 6px; panel at x=560 from y=6; figure cards at
y=126, 358x145.2; feature block at y=291.2, 736x219.8; watermark a 520px square 140px past the
panel's right edge and 120px below it, opacity 0.06.

The device login stays Nextcloud's button (it opens the passwordless form inside the card). Moving
a node Vue renders would break its patching, so the footer gets a twin link that presses the button.
The twin is drawn on every light-layout login page and shown only with the aside, so the card keeps
its own strip below 1024px and on every other set.

Remember me: Nextcloud ticks it by default and offers no setting for it. The script presses the box
once, which keeps the form's own state in step; it marks the card so a re-render never unticks the
reader's own tick.
