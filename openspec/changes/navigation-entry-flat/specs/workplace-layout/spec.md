## ADDED Requirements

### Requirement: The navigation entries can be drawn flat from one shared sheet

A token set MAY name `navigation_entry_style: "flat"` in its `layout` block. While the option resolves to `flat`, the settings foldout above the navigation footer MUST be drawn as one of the footer entries by one shared stylesheet. A set keeps only its own values (height, padding, colour, type and the `--thematiq-nav-settings-gap` and `--thematiq-nav-settings-radius` tokens), never a copy of the shared rules.

#### Scenario: A fix lands everywhere

- GIVEN the sets that name `navigation_entry_style: "flat"`
- WHEN a shared visual fix is made in `css/navigation-entry-flat.css`
- THEN every one of those sets shows it without a per-set copy

#### Scenario: A set that does not ask keeps Nextcloud's foldout

- GIVEN a set that does not name the option
- WHEN a page renders with it
- THEN `navigation-entry-flat` is not among its layout stylesheets

#### Scenario: The administrator's choice wins

- GIVEN a set that names `flat`
- WHEN the administrator stores `navigation_entry_style` as `default`
- THEN the shared sheet is not loaded for that set
