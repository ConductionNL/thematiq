# Design: Header style dark

## Decisions
- **A difference sheet over the workplace bar, like hairline.** The workplace bar already draws the brand block, the pinned apps, the light search field, the bell and the name and role chip. The dark bar only recolours it, so it loads after `css/header-workplace.css` exactly as `css/header-hairline.css` does. One more entry in `WORKPLACE_HEADER_STYLES`, no new machinery.
- **Recolour by redefining Nextcloud's variables on the bar.** The workplace sheet reads `--color-main-text`, `--color-text-maxcontrast`, `--color-border`, `--color-background-hover` and `--color-main-background`. The dark sheet redefines them on `#header` from the set's header tokens, so every rule of the workplace sheet follows without being repeated. Muted text, lines and hover fills are the header text colour mixed with transparency (`color-mix`), so they work on any dark colour a set picks.
- **The page's colours are captured on the body first.** A custom property resolves where it is declared, so `--thematiq-page-*` on the body hold the page's values. The search field and every menu that opens from the bar (quick add, notifications, contacts, account) set Nextcloud's variables back to those, so a field reads as a field and a menu as a menu.
- **The set's header colour is read before the light layout resets it.** `css/workplace-layout.css` sets `--nldesign-color-header-background` to the main background on the bar. The body still holds the set's own value, so the dark sheet reads it there (`--thematiq-dark-bar-background`), with `--color-primary` behind it.
- **Generic.** Any set may name `dark` with the light workplace layout. The officeeu set names it in a second step, after a render check, because it also switches that set to the light workplace layout.

## Not verified here
Cloud workers have no Docker. The selectors are the workplace sheet's own; a render on the Office EU demo (:8820) is the coordinator's check.
