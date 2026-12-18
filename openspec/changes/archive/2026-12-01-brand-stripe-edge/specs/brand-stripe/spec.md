## ADDED Requirements

### Requirement: Which Edge Of The Top Bar The Stripe Runs Along Is A Layout Option
The app MUST store the edge in the app config key `brand_stripe_edge`: `bottom`, `top`, or empty
for "follow the theme". A token set MAY name it in its `layout` block. `bottom` MUST be what a set
that names nothing gets. It MUST only matter while the stripe is on. `top` MUST load
`css/brand-stripe-top.css` after the stripe's other stylesheets; that sheet MUST hold one rule, on
the exact selector the shared rule uses for the top bar, with `top: 0` and `bottom: auto`, and MUST
leave the login card's copy alone. The option MUST travel in the configuration bundle as
`config.layoutOptions.brandStripeEdge`.

#### Scenario: A set names the top edge
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN a set whose layout block names `brand_stripe: true` and `brand_stripe_edge: "top"`
- AND no stored choice
- WHEN the stylesheets are resolved
- THEN they MUST include `brand-stripe` followed, after any placement sheet, by `brand-stripe-top`

#### Scenario: A set that names nothing keeps the bottom edge
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN a set without `brand_stripe_edge`
- WHEN the options are resolved
- THEN `brandStripeEdge` MUST be `bottom` and `brand-stripe-top` MUST NOT load

#### Scenario: The top edge sheet moves only the bar's copy
@e2e exclude Static file check: tests/vitest/layoutOptions.spec.js compares the selector with the shared rule
- GIVEN `css/brand-stripe-top.css`
- WHEN it is read
- THEN it MUST hold one rule on the top bar's pseudo-element with `top: 0` and `bottom: auto`
- AND it MUST NOT name the login card

#### Scenario: An unknown edge is refused
@e2e exclude Pure controller logic: PHPUnit tests/Unit/Controller/LayoutControllerTest.php
- GIVEN a save request with `brandStripeEdge: "left"`
- WHEN it is handled
- THEN the answer MUST be HTTP 400 and nothing MUST be stored
