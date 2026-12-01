## Decisions

### D1 The form is a fixed column, the widgets fill the panel
The board kvk/SignIn draws the form in a 560px column and a panel filling the rest. A 12-column
grid over the whole window cannot draw a 560px column at every width, so the form is not a grid
item: it is the fixed column of #2428 (`formSide` `start` or `end`, width
`--thematiq-login-form-width`, default 560px), always present, never removable, never configured
away. The widgets are placed on a 12-column `CnWidgetGrid` inside the panel (the
`aside.thematiq-login-aside` of #2428, now `data-thematiq-login-grid`). Below 1024px the panel
follows the form in one column (the #2428 rule hid the aside there; a grid with a notice must not
hide it, so widgets stack under the form, the figures and feature keep the #2428 behaviour of not
being drawn on narrow screens through their own `hideNarrow` prop, default true for the two
derived from an aside).

### D2 CnWidgetGrid with `host="public"`
nextcloud-vue's `CnWidgetGrid` renders a read-only CSS grid by default and a GridStack grid with
`editable`. With `host="public"` it mounts only catalogue entries registered `public: true` and
never consults any other registry, so an unknown or non-public type renders an inert placeholder
and its code never runs. thematiq registers its seven `login-*` types with `registerDashboardWidget`
in its own bundle. The components are thematiq's: nextcloud-vue's own public entry (`/public`) has
no notice/links/figures widgets, and its catalogue widgets depend on `@nextcloud/*`. They take every
string as a prop and import nothing from `@nextcloud/*` except what the login page already loads.

### D3 One bundle, loaded only when there is a grid
`src/loginGrid.js` is bundled by webpack into `js/vendor/loginGrid.js` (gitignored, built by
`npm run build`, like the setup wizard). `LoginCopyService` adds it only on the login page, only
with the light workplace and only when the resolved copy has a grid. Zuiddrecht and baarn resolve
no grid and load nothing new: their compdiff baseline cannot move.

### D4 Config shape and resolution (server side)
```json
"grid": {
  "formSide": "start",
  "widgets": [
    { "id": "figures", "widgetKey": "login-figures", "gridX": 0, "gridY": 0, "gridWidth": 12, "gridHeight": 1,
      "props": { "figures": [ { "label": {"nl": "...", "en": "..."}, "value": "1.248", "caption": "..." } ] } }
  ]
}
```
`LoginGrid::fromSource` validates every widget against its type's schema (known keys only, strings
or language maps, at most 24 widgets, x/y/w/h integers in range), picks the page's language, drops
an expired `login-text` and a `login-notice` outside its window (server time, so a cached page
never shows a stale notice for long), and refuses addresses outside the allowed schemes. What
reaches the page (initial state `thematiq/login-grid`) is already safe text. The administrator's
override (`login_grid_<set>` in app config) replaces the set's grid as a whole.

### D5 Markdown without HTML
`login-text` renders markdown with a small renderer in the bundle: paragraphs, headings (h3, h4),
bold, italic, links, bullet and numbered lists, line breaks. It builds DOM nodes with
`createElement` and `textContent`; raw HTML in the source is shown as text. No `v-html`.

### D6 Editor
The admin panel gets a "Login page" card per set that mounts `CnWidgetGrid` `editable` (GridStack)
with the set's resolved grid plus an "Add widget" menu of the seven types and a form per type. Save
posts the whole grid to `PUT /apps/thematiq/api/login-grid/{set}` (admin only); Reset deletes the
override. The same server validation (D4) runs on save and returns the refused fields.
