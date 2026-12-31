---
status: done
---

## Purpose
Documentation site content and structure specification.

@e2e exclude Documentation/Docusaurus site spec — all scenarios describe docs-site file structure, sidebar ordering, and build output; not part of the Nextcloud admin UI that can be tested against localhost:8080.

## Requirements

### Requirement: Documentation landing page
The documentation site SHALL have an `intro.md` file at `docs/intro.md` that serves as the entry point for all documentation. It SHALL provide a high-level overview of what nldesign is, link to key sections (getting started, features, reference), and use the Docusaurus `slug: /` frontmatter to become the docs root.

#### Scenario: Visitor opens documentation
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Visitor opens documentation, the intro links to getting started, features and reference (vitest)
- **WHEN** a visitor navigates to `/docs/` on the documentation site
- **THEN** they see the intro page with a description of nldesign, its purpose, and navigation links to getting started, features, and reference sections

### Requirement: Getting started guide
The documentation SHALL include a `docs/getting-started/` directory containing an installation and configuration guide. The guide SHALL cover: installing the app from the Nextcloud App Store, selecting a token set via admin settings, and verifying the theme is applied.

#### Scenario: New administrator follows getting started guide
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: New administrator follows getting started guide, installation comes before configuration (vitest)
- **WHEN** an administrator reads the getting started guide
- **THEN** they find step-by-step instructions for installing nldesign, navigating to admin settings, selecting a token set, and confirming the theme is active

#### Scenario: Getting started sidebar ordering
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Getting started sidebar ordering, Getting Started is the first section after the intro (vitest)
- **WHEN** the documentation site sidebar renders
- **THEN** the "Getting Started" section appears as the first section after the intro page (sidebar_position: 1)

### Requirement: Features overview section
The documentation SHALL include a `docs/features/` directory with pages covering: token sets overview, 7-layer CSS architecture, theming sync, admin settings panel, optional toggles (hide slogan, menu labels), and icon library.

#### Scenario: Visitor browses features
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Visitor browses features, the feature pages the spec names exist (vitest)
- **WHEN** a visitor expands the "Features" section in the sidebar
- **THEN** they see individual pages for token sets, CSS architecture, theming sync, admin settings, toggles, and icons

#### Scenario: Token sets showcase page
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Token sets showcase page, every listed set names its organisation and a primary colour (vitest)
- **WHEN** a visitor opens the token sets feature page
- **THEN** they see a listing of all 39 available token sets with organization name, primary color, and description

### Requirement: Reference section with existing docs
The documentation SHALL include a `docs/reference/` directory containing the existing technical documentation: tokens.md, mappings.md, compliance.md, token-audit.md, assets.md, and brand-identity.md. Each file SHALL retain its existing content and have `sidebar_position` frontmatter for ordering.

#### Scenario: Existing doc content preserved
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Existing doc content preserved, each technical reference page is still there with content (vitest)
- **WHEN** a visitor navigates to a reference page (e.g., token mappings)
- **THEN** they see the same content that was previously at the root of the docs folder

#### Scenario: Reference sidebar ordering
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Reference sidebar ordering, Reference follows Features (vitest)
- **WHEN** the documentation site sidebar renders
- **THEN** the "Reference" section appears after "Features" (sidebar_position: 3)

### Requirement: Integration guide for app developers
The documentation SHALL include a page explaining how Nextcloud app developers can ensure their apps are compatible with nldesign. It SHALL cover: using standard Nextcloud CSS variables, avoiding hardcoded colors, testing with nldesign enabled, and using the `--nldesign-*` token namespace.

#### Scenario: App developer reads integration guide
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: App developer reads integration guide, it covers variables, hardcoded colours, testing and the token namespace (vitest)
- **WHEN** a Nextcloud app developer reads the integration guide
- **THEN** they find concrete guidance on CSS variable usage, color avoidance patterns, and testing procedures to ensure nldesign compatibility

### Requirement: Enhanced homepage feature cards
The homepage SHALL display feature cards that describe nldesign's key capabilities: token sets, CSS architecture, government compliance, easy configuration, app compatibility, and open source nature. Each card SHALL have a title and a brief description.

#### Scenario: Visitor lands on homepage
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Visitor lands on homepage, six feature cards each carry a title and a description (vitest)
- **WHEN** a visitor opens the documentation site root URL
- **THEN** they see a hero section with the app name and tagline, plus 6 feature cards summarizing nldesign's capabilities

#### Scenario: Homepage documentation link
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Homepage documentation link, the Read the docs button opens the intro page, not the tokens reference (vitest)
- **WHEN** a visitor clicks the "Documentation" button on the homepage
- **THEN** they are navigated to the docs intro page (`/docs/intro`), not to the tokens reference page

### Requirement: Documentation builds without errors
The Docusaurus build SHALL complete without errors after all documentation changes. All internal links between pages SHALL resolve correctly. The auto-generated sidebar SHALL reflect the new directory structure.

#### Scenario: Clean build after reorganization
- **WHEN** `npm run build` is executed in the `docusaurus/` directory
- **THEN** the build completes successfully with no broken link errors

#### Scenario: Sidebar reflects directory structure
@e2e exclude documentation site files; covered by tests/vitest/docsContentStructure.spec.js::Scenario: Sidebar reflects directory structure, the sidebar is generated from the docs folders (vitest)
- **WHEN** the built site is served
- **THEN** the sidebar shows sections for Getting Started, Features, and Reference as collapsible groups

## Current Implementation Status

**Fully implemented:**
- `docs/intro.md` exists as the documentation entry point
- `docs/getting-started/` directory exists with `installation.md` and `configuration.md`
- `docs/features/` directory exists with pages: `token-sets.md`, `css-architecture.md`, `theming-sync.md`, `admin-settings.md`, `toggles.md`, `app-compatibility.md`
- `docs/reference/` directory exists with: `tokens.md`, `mappings.md`, `compliance.md`, `token-audit.md`, `assets.md`, `brand-identity.md`, `development.md`, `icons.md`
- Docusaurus infrastructure at `docusaurus/` with `docusaurus.config.js`, `sidebars.js`, `package.json`
- Homepage with feature cards in `docusaurus/src/pages/index.js` and `docusaurus/src/components/HomepageFeatures/`
- Docusaurus `build/` directory exists (site has been built at least once)

**Additional content beyond spec (implemented):**
- `docs/GOVERNMENT-FEATURES.md` -- additional document not mentioned in spec
- `docs/reference/development.md` and `docs/reference/icons.md` -- additional reference pages
- `docs/features/app-compatibility.md` -- app compatibility page

**Not yet implemented:**
- All core requirements appear to be implemented. The integration guide for app developers may be partially covered by `docs/features/app-compatibility.md`.

**Note:** The `docs/` directory lives at `nldesign/docs/` (not inside `docusaurus/`). Docusaurus is configured to read from the parent `docs/` folder.

## Standards & References
- Docusaurus documentation framework: https://docusaurus.io/
- NL Design System community: https://nldesignsystem.nl/
- Rijkshuisstijl brand guidelines: https://www.rijkshuisstijl.nl/
- WCAG AA accessibility compliance for documentation sites

## Specificity Assessment
- This spec is reasonably specific for documentation content requirements. It defines directory structure, page topics, sidebar ordering, and build requirements.
- The spec does not prescribe exact `sidebar_position` values for each page -- it references them conceptually.
- The spec mentions "39 available token sets" on the token sets showcase page -- this should stay in sync with the actual count (currently 39 CSS files in `css/tokens/`).
- The integration guide requirement is vague: "concrete guidance on CSS variable usage, color avoidance patterns, and testing procedures" -- could be more specific.
- Open question: Should `docs/GOVERNMENT-FEATURES.md` be incorporated into the structured docs hierarchy or removed?
