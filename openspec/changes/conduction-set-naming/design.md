# Design: conduction-set-naming

## Shared layer first

The rule of the fleet: a fix goes in the shared token-driven layer, a set's override file only for true brand. This change follows it:

| Need | Where | Why there |
|---|---|---|
| Brand block uses the set's app name | `js/header-brand.js`, new `setTitle(appId)` reading `appTitles` of the `thematiq` / `app-menu` initial state (trimmed, own property only) | Every set with `app_titles` benefits; no set code |
| Configured icon on mask tiles | `js/app-menu.js`: where it sets `--thematiq-app-icon` on `.app-item__circle`, also set `--app-icon-url` on `.app-icon__img` when present | Nextcloud 35.0.4 markup, every set |
| Uniform navigation labels | `css/systems/nldesign/element-overrides.css`, `@container style(--thematiq-nav-label-uniform: 1)`, beside the existing `--thematiq-nav-new-sized` rule | A token flag any nldesign set can turn on |
| Launchpad, Cases, Projects | `token-sets.json` `conduction-new.app_menu.app_titles` | Brand naming, config not code |
| Hexagons on Launchpad's tile | `token-sets.json` `conduction-new.app_menu.app_icons.launchpad.path` | Brand glyph as config |
| Nine blocks on the grid button | remove the `--tq-icon` hexagon override from `css/token-overrides/conduction-new.css` | Less per-set CSS: the shared rule in `css/header-workplace.css` already draws the nine blocks |
| 400 weights, cobalt-900 | tokens in `css/token-overrides/conduction-new.css` `:root` and `css/tokens/conduction-new.css` | Token values, no rules |

## The uniform label rule

```
@container style(--thematiq-nav-label-uniform: 1) {
  body:not(#x) :is(#content, #content-vue) #app-navigation-vue
    :is(.app-navigation-entry__name, .left-sidebar-button__text, .button-vue--tertiary .button-vue__text) {
    font-size: var(--thematiq-nav-font-size, 14px);
    font-weight: var(--thematiq-nav-font-weight, 400) !important;
    color: var(--color-main-text) !important;
  }
}
```

Inside the navigation scope `--color-main-text` is already the set's navigation colour (`--nldesign-component-navigation-color`). `:not(#x)` lifts it over the app sheets without naming an app.

## The brand name order

With `--thematiq-brand-name: menu`: the page's `data-page-name`, then the apps menu's group title for the app, then the set's `app_titles` name, then Nextcloud's navigation name. Without it: the set's `app_titles` name, then Nextcloud's navigation name. The administrator's `app_titles` entry already wins over the set's in `appTitles`.

## Values for conduction-new

- `app_titles`: `{"dossiq": {"nl": "Zaken", "en": "Cases"}, "integration_openproject": {"nl": "Projecten", "en": "Projects"}}`; `launchpad` removed.
- `app_icons.launchpad.path` (24 px, filled): `M12 1.5 15.5 3.5v4L12 9.5 8.5 7.5v-4ZM5 5.5 8.5 7.5v4L5 13.5l-3.5-2v-4Zm14 0 3.5 2v4L19 13.5l-3.5-2v-4ZM12 9.5l3.5 2v4L12 17.5l-3.5-2v-4Zm-7 8 3.5 2v4L5 21.5l-3.5-2v-4Zm14 0 3.5 2v4L19 21.5l-3.5-2v-4Z` (the cluster the set's grid button drew until now).
- The grid icon rule in the override keeps only `width: 22px; height: 22px`.
- `--thematiq-nav-font-size: 15px` (unchanged), `--thematiq-nav-font-weight: 400`, `--thematiq-nav-active-weight: 400`, `--thematiq-navigation-rail-weight: 400`, `--thematiq-nav-label-uniform: 1`, `--nldesign-component-navigation-color: var(--c-cobalt-900)`; icons keep cobalt-400.
- Regenerate `css/tokens/dark/conduction-new.css` with the DarkPaletteService, `token-sets.compiled.php` with `composer compile:manifest`, the reference docs and shell catalogue with their generators, and the CSS golden fixtures.

## Design canon

There is no Nextcloud board of conduction-new with these names yet. OpenProject's twin boards are what Nextcloud aligns to:

- `screens/op-global-menu.png`: the OpenProject bar with the nine blocks button and its app menu (board openproject/OpGlobalMenu).
- `screens/app-menu-open.png`: the Nextcloud app menu as the boards draw it (board werkplek/AppMenu, Zuiddrecht): in conduction-new its Dossiq tile reads "Zaken" / "Cases", the Launchpad tile "Launchpad" with the hexagons, and the OpenProject tile "Projecten" / "Projects".

The conduction Header and Sidebar boards in the design system (identity.conduction.nl/screens) still draw the hexagon grid button and 500/700 labels. If Ruben confirms this change, those boards are amended to match in the design-system repo, so board and set agree again.
