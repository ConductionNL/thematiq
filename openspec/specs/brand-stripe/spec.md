# brand-stripe Specification

## Purpose
An optional stripe of three colours along the bottom edge of the Nextcloud top bar, and on the login page. The colours, their ratio and the height come from tokens, a token set may turn the stripe on by default, and an administrator's own choice always wins. It is off for every set that does not ask for it.

## Requirements

### Requirement: The Brand Stripe Is An Admin Option
The app MUST store the choice in the app config key `brand_stripe`. The value MUST be `1`, `0`,
or empty for "follow the theme". `POST /settings/layout` MUST store it together with the
workplace layout. The stripe MUST be off for every set that does not turn it on.

#### Scenario: The choice is stored
@e2e exclude covered by tests/Unit/Controller/LayoutControllerTest.php::testAChoiceIsStoredAndAudited (phpunit)
- GIVEN an administrator
- WHEN `POST /settings/layout` is called with `brandStripe=1`
- THEN `brand_stripe` MUST be stored as `1`

### Requirement: The Stripe Is One Conditional Stylesheet
`CssInjectionService` MUST emit `css/brand-stripe.css` only while the stripe resolves to on. The
stylesheet MUST draw the stripe on the top bar, MUST NOT take pointer events and MUST NOT change
the height of the bar.

#### Scenario: Off loads nothing
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testAStoredLayoutChoiceWinsOverTheSet (phpunit)
- GIVEN the stripe resolves to off
- WHEN a page is rendered
- THEN `brand-stripe` MUST NOT be emitted

### Requirement: Colours And Ratio Come From Tokens
The stripe MUST read `--nldesign-brand-stripe-color-1`, `-color-2` and `-color-3`, the unitless
`--nldesign-brand-stripe-ratio-1`, `-ratio-2` and `-ratio-3`, and `--nldesign-brand-stripe-height`.
A set that declares none MUST get three equal bands in the primary colours, 4px high.

#### Scenario: Zuiddrecht draws six, three, one
@e2e exclude a pure data rule on the shipped zuiddrecht token file (the gradient stops it resolves to), not a page property; tests/vitest/workplaceLayout.spec.js resolves the stops
- GIVEN the `zuiddrecht` tokens
- WHEN the stops are resolved
- THEN red MUST run to 60%, blue to 90% and red to the end, 5px high

### Requirement: The Stripe Is Drawn Where A Design System Switches Pseudo-Elements Off
The NL Design and La Suite stylesheets disable the top bar's pseudo-elements with
`content: none !important` and `display: none !important`. The stripe rule MUST declare `content`
and `display` with `!important` at a specificity that is not lower, so the stripe is drawn.

#### Scenario: The stripe outranks the reset
@e2e exclude covered by tests/vitest/brandStripeSheets.spec.js::outranks every design-system reset of the bar pseudo-element (vitest)
- GIVEN every rule under `css/systems/` that sets `content: none` on `#header::after`
- WHEN the stripe rule is read
- THEN it MUST declare `content: ''` and `display: block`, both `!important`
- AND its specificity MUST be at least that of each reset

### Requirement: The Login Card Carries The Stripe
While the stripe is on, the login page MUST draw it along the top edge of the login card, from
the same tokens.

#### Scenario: One set of tokens, two places
@e2e exclude covered by tests/vitest/brandStripeSheets.spec.js::draws the bar and the login card stripe from one rule of colours, stops and height (vitest)
- GIVEN `css/brand-stripe.css`
- WHEN its rules are read
- THEN the header stripe and the login card stripe MUST share one rule for the colours, the stops and the height
- AND the login card stripe MUST sit at `top: 0`

### Requirement: The Component Library Gets The Same Tokens
While the stripe is on, the stylesheet MUST set `--cn-brand-stripe-color-1`, `-color-2`, `-color-3`,
`--cn-brand-stripe-ratio-1`, `-ratio-2`, `-ratio-3` and `--cn-brand-stripe-height` on `:root`, each
from its `--nldesign-brand-stripe-*` token with the fallback the top bar stripe uses, so the
library's stripe component draws the same bands.

#### Scenario: A portal header matches the top bar
@e2e exclude covered by tests/vitest/brandStripeAndTextboxEdge.spec.js::declares the seven --cn-brand-stripe-* properties, each reading its --nldesign-brand-stripe-* token (vitest)
- GIVEN `css/brand-stripe.css`
- WHEN its `:root` rule is read
- THEN it MUST declare the seven `--cn-brand-stripe-*` properties
- AND each MUST read the matching `--nldesign-brand-stripe-*` token

### Requirement: Where The Stripe Is Drawn Is An Admin Option
The app MUST store the placement in the app config key `brand_stripe_placement`:
`header-and-login`, `header`, `login`, or empty for "follow the theme". It MUST only matter while
the stripe is on. `header-and-login` MUST be what a set that names nothing gets. The stripe MUST
keep its one shared rule; a placement other than both MUST load one further stylesheet after it
that takes the other copy off, on the exact selector the shared rule uses, with `content: none`
and `display: none` both `!important`.

#### Scenario: The top bar only
@e2e exclude covered by tests/vitest/brandStripeSheets.spec.js::hides only the login card copy in the top-bar-only sheet (vitest)
- GIVEN `css/brand-stripe-header-only.css`
- WHEN it is read
- THEN it MUST hold one rule on the login card's pseudo-element with `content: none !important`

#### Scenario: The login card only
@e2e exclude covered by tests/vitest/brandStripeSheets.spec.js::hides only the top bar copy in the login-card-only sheet (vitest)
- GIVEN `css/brand-stripe-login-only.css`
- WHEN it is read
- THEN it MUST hold one rule on the top bar's pseudo-element with `content: none !important`

#### Scenario: A stored placement wins over the set
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testAStoredNewerChoiceWinsOverTheSet (phpunit)
- GIVEN the stored placement `login` and the active set `zuiddrecht`
- WHEN the stylesheets are resolved
- THEN they MUST include `brand-stripe` followed by `brand-stripe-login-only`

### Requirement: Which Edge Of The Top Bar The Stripe Runs Along Is A Layout Option
The app MUST store the edge in the app config key `brand_stripe_edge`: `bottom`, `top`, or empty
for "follow the theme". A token set MAY name it in its `layout` block. `bottom` MUST be what a set
that names nothing gets. It MUST only matter while the stripe is on. `top` MUST load
`css/brand-stripe-top.css` after the stripe's other stylesheets; that sheet MUST hold one rule, on
the exact selector the shared rule uses for the top bar, with `top: 0` and `bottom: auto`, and MUST
leave the login card's copy alone. The option MUST travel in the configuration bundle as
`config.layoutOptions.brandStripeEdge`.

#### Scenario: A set names the top edge
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testKvkWearsTheTopBand (phpunit)
- GIVEN a set whose layout block names `brand_stripe: true` and `brand_stripe_edge: "top"`
- AND no stored choice
- WHEN the stylesheets are resolved
- THEN they MUST include `brand-stripe` followed, after any placement sheet, by `brand-stripe-top`

#### Scenario: A set that names nothing keeps the bottom edge
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testZuiddrechtWearsTheNewerDefaults (phpunit)
- GIVEN a set without `brand_stripe_edge`
- WHEN the options are resolved
- THEN `brandStripeEdge` MUST be `bottom` and `brand-stripe-top` MUST NOT load

#### Scenario: The top edge sheet moves only the bar's copy
@e2e exclude covered by tests/vitest/brandStripeSheets.spec.js::moves only the bar's copy to the top edge in the top-edge sheet (vitest)
- GIVEN `css/brand-stripe-top.css`
- WHEN it is read
- THEN it MUST hold one rule on the top bar's pseudo-element with `top: 0` and `bottom: auto`
- AND it MUST NOT name the login card

#### Scenario: An unknown edge is refused
@e2e exclude an API refusal: the settings form offers only top and bottom, so no browser path sends an unknown edge; tests/Unit/Controller/LayoutControllerTest.php
- GIVEN a save request with `brandStripeEdge: "left"`
- WHEN it is handled
- THEN the answer MUST be HTTP 400 and nothing MUST be stored

### Requirement: The login card may wear a stripe of its own
A set MAY name `--nldesign-login-brand-stripe-image` and `--nldesign-login-brand-stripe-height`.
While the stripe is on, the login card MUST draw that image at that height; without them it MUST
draw the bar's stripe exactly as before.

#### Scenario: A set names a login stripe
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::lets the login card wear a stripe of its own, the bar's stripe without one (vitest)
- GIVEN the `baarn` set with the stripe on
- WHEN the login page renders
- THEN the card's stripe MUST be gold, blue and gold in 6, 3 and 1, 5px high, and the top bar's
  stripe MUST stay 200px of gold and blue, 4px high

#### Scenario: A set names none
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::is one shared rule for the top bar and the login card, plus where each one sits (vitest)
- GIVEN a set without the two login tokens
- WHEN the login page renders
- THEN the card MUST wear the bar's stripe at the bar's height
