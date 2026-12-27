# Header style dark

## Why
The Office EU boards (design-system screens-src/officeeu, Header and Main) draw a navy bar with the product lockup, a light search field that reads as a field, a bell and the person's name and role. The live Office EU Files shows Nextcloud's own bar: the app icon is dark on navy, the search field is dark and does not read as a field, and the avatar has no name or role. Name and role, the light search field and the brand block live only in the workplace header (`css/header-workplace.css`, `HeaderUserService`, `js/header-user.js`), which is drawn for a white bar. The archived change 2026-12-12-officeeu-token-set therefore said the officeeu layout MUST NOT name a workplace header style. The coordinator decided on 15 Dec 2026 to add a generic dark variant of the workplace bar as a new `header_style` value and to lift that MUST NOT for this value only.

## What changes
- A new header style `dark`, beside `default`, `workplace` and `hairline`. Like `hairline` it loads `css/header-workplace.css` and then its own differences, `css/header-dark.css`, and only with the light workplace layout.
- `css/header-dark.css` draws the bar on the set's own header colour (`--nldesign-color-header-background`, as the set declares it) with the set's header text colour for text, icons, dividers and hover fills. The search field and every menu that opens from the bar keep the page's own colours. No colour is written; every value reads a token.
- The admin layout panel offers the new value.
- A follow-up in this change names `workplace_layout: light` and `header_style: dark` in the officeeu set, after a render check.

## Impact
lib/Service/LayoutOptionValues.php, lib/Service/LayoutStylesheets.php, css/header-dark.css, js/admin-layout-panel.js, js/admin.js, tests/Unit/Service/LayoutOptionsServiceTest.php. No PHP knows about Office EU.
