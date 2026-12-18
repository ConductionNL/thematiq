# Guest pages: no empty icon box, a middle dot in the footer

## Why
On Nextcloud's guest pages (403 "Toegang verboden", maintenance, and in part 404, the password reset and a missing public share) in the light workplace, measured on Nextcloud 34 with conduction-new:
1. an empty white box sat at the top of the 403 card: the NL Design sheet paints every div in `.body-login-container` with the main background, and its `background` shorthand wipes the `.icon-big` icon (the lock), leaving a 468 by 70 white block;
2. the footer read "Conduction – Demo-omgeving, alle gegevens zijn verzonnen": core joins the name and the slogan with an en dash, where the boards and the login page's own footer use a middle dot.

## What changes
- css/workplace-login.css hides every guest page's `.icon-big` in the light workplace (the boards draw no icon; 404's search icon already went this way).
- css/systems/nldesign/theme.css no longer paints `.icon-big` as a card, so sets outside the light workplace show Nextcloud's icon instead of a white box.
- js/guest-footer.js swaps the dash after the name's link for " · " on the login page and every guest page in the light workplace, keeping the slogan and the legal links (LoginCopyService::injectGuestFooter(), called from ThemeInjectionListener for the login, guest and error contexts when themed).
- The guest logo already shows the set's logo; conduction-new's logo is the Conduction wordmark, which is why it reads as text. Unchanged here; env-conduction-signin-theme decides the brand on login, and the guest pages follow the same header.
