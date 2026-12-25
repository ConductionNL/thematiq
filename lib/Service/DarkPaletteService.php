<?php

/**
 * NL Design Dark Palette Service.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/dark-mode/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\DarkPaletteServiceInterface;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCP\App\IAppManager;
use Psr\Log\LoggerInterface;

/**
 * Derives, verifies, and materialises dark-mode CSS variants for NL Design
 * token sets.
 *
 * NL Design System ships no dark mode, so every token set is light-only.
 * This service derives a dark palette algorithmically (preserve hue, invert
 * the lightness scale), verifies every WCAG-checked pair still reaches AA
 * 4.5:1 via {@see ContrastService}, honours hand-authored
 * `@media (prefers-color-scheme: dark)` overrides in the token set file
 * (which always win and are never rewritten), and renders the result as a
 * static `css/tokens/dark/{id}.css` file. Generation is build/install-time
 * only — never per request.
 *
 * Token classification note: the existing {@see TokenRegistry} covers the
 * `--color-*` custom-overrides editor (a distinct concern, mapped onto core
 * Nextcloud variable names), not the `--nldesign-*` token-set primitives this
 * service derives. Classification here is therefore a dedicated, local
 * background/text split driven by the `--nldesign-*` naming convention
 * (see {@see self::isTextClass()}), not a reuse of TokenRegistry.
 *
 * @spec openspec/specs/dark-mode/spec.md
 *
 * @SuppressWarnings(PHPMD.ExcessiveClassLength)     - This class is the full dark-palette
 * derivation + WCAG verification/repair + dual-scope CSS rendering + generation/freshness
 * pipeline (RGB<->HSL colour math, the binary-search repair loop, hand-authored override
 * merging, and file I/O). Every method is small, single-purpose, and independently unit
 * tested; splitting further would fragment one cohesive, well-tested algorithm across
 * multiple classes without reducing real complexity (see DesignTokensMapper/
 * ComplianceReportService/UpstreamFreshnessService for the same precedent in this app).
 * @SuppressWarnings(PHPMD.TooManyMethods)           - see the ExcessiveClassLength rationale above.
 * @SuppressWarnings(PHPMD.ExcessiveClassComplexity) - see the ExcessiveClassLength rationale above.
 */
class DarkPaletteService implements DarkPaletteServiceInterface {

	/**
	 * The generated-file format/algorithm version, embedded in the header
	 * comment so a future algorithm change can force regeneration.
	 *
	 * Version 2 resolves `var()` aliases before deriving (see
	 * {@see self::resolveAlias()}) and classifies text-class tokens by the
	 * `-color` / `-background-color` convention the utrecht and municipal
	 * families use, not only by the word "text".
	 *
	 * Version 3 keeps a translucent light value's alpha on its dark value
	 * (`#rrggbbaa`) and darkens 8-digit hex tokens, which it used to skip.
	 *
	 * Version 4 reads "text" as a whole word of the token name, so `textbox`
	 * surfaces darken instead of landing mid-grey, and repairs the label and
	 * input pairs in {@see self::CONTROL_PAIRS} (thematiq#938).
	 *
	 * Version 5 keeps the page background dark whatever light value it
	 * derives from (see {@see self::PAGE_BACKGROUND_MAX_LUMINANCE}, thematiq#952).
	 *
	 * Version 6 adds the secondary button labels and the link colour to
	 * {@see self::CONTROL_PAIRS}, and measures a transparent fill against the
	 * page it shows (thematiq#969).
	 *
	 * Version 7 leaves a band that is already dark alone (see
	 * {@see self::DARK_BANDS}), repairs the hero band's foregrounds against
	 * the primary fill it sits on, and the semantic link colour and its hover
	 * against the page (thematiq#1021).
	 *
	 * Version 8 gives the error chip and button label a colour that reads on
	 * the derived error fill (see {@see self::withErrorLabel()}, thematiq#1027).
	 *
	 * Version 9 repairs the body text against the selected navigation entry's
	 * wash, at rest and hovered (see {@see self::WASH_PATTERN}, thematiq#1051).
	 *
	 * Version 10 also scopes both blocks to `:root` (see
	 * {@see self::ROOT_SYSTEM_DARK}), repairs the hero type against a hero
	 * ground the set names, the footer text on the footer's bottom band, and
	 * the primary's hover fill under the primary's text.
	 *
	 * The action colour (see {@see self::ACTION_TOKENS}) came without a new
	 * version: it changes the output only for a set that declares one, and no
	 * set did when it was added, so every existing file is still what this
	 * version writes.
	 */
	public const GENERATOR_VERSION = 10;

	/**
	 * The optional action colour of a set: the main button apart from the
	 * primary. In dark it is treated as the primary is. It keeps its light
	 * value when its own text already reads on it (the brand exception), its
	 * text is repaired against it like any other pair, and a set that declares
	 * the colour without a text gets the primary's text to start from, which
	 * is what the light stylesheet falls back to.
	 *
	 * @var array<int, string>
	 */
	private const ACTION_TOKENS = ['--nldesign-color-action', '--nldesign-color-action-hover', '--nldesign-color-action-text'];

	/**
	 * Nextcloud's own dark main background, which the navigation paints and
	 * the nldesign stylesheets leave alone (REQ-CSS-007).
	 */
	public const NEXTCLOUD_DARK_MAIN_BACKGROUND = '#171717';

	/**
	 * The dark workspace of a set whose page and workspace share one light grey.
	 *
	 * In the light such a set paints the page and the workspace (the content
	 * surface) one grey that white cards stand out from. Inverted, that grey
	 * lands at or above Nextcloud's dark cards ({@see self::NEXTCLOUD_DARK_MAIN_BACKGROUND}),
	 * so the cards sink into it (#F5F6F8 became #171a20). #121315 sits below
	 * the cards and keeps every text colour of those sets at AA. Nextcloud also
	 * keeps the light theming background as the page colour in the dark, so the
	 * page (`--color-background-plain`) takes the dark workspace too, with the
	 * main text on it. Seven sets carried this by hand in their override file
	 * until the generator derived it (thematiq-inheritance part 2).
	 */
	public const DARK_WORKSPACE = '#121315';

	/**
	 * The content surface token: the workspace the cards stand on.
	 */
	private const WORKSPACE_TOKEN = '--nldesign-component-content-surface-background-color';

	/**
	 * The hues a status badge mixes into the ink when a set names no pill text.
	 *
	 * The dossiq app draws a status pill on `--nl-color-<hue>-light` with
	 * `--nl-color-<hue>-text` as its text, or, where a set names no text, this
	 * NL Design System hue mixed {@see self::STATUS_HUE_SHARE} into
	 * `--nldesign-color-text`. Inverted, a tint can stay light enough that the
	 * mix falls under AA (purple 4.43:1, teal 3.85:1 on the school sets), so
	 * {@see self::withStatusTints()} darkens such a tint until it reads. Five
	 * sets carried darker purple and teal tints by hand in their override file
	 * until the generator derived them (thematiq-inheritance part 2).
	 *
	 * @var array<string, string>
	 */
	private const STATUS_HUES = [
		'blue' => '#0b71ab',
		'purple' => '#762f8e',
		'green' => '#39870c',
		'orange' => '#e17000',
		'red' => '#d52b1e',
		'teal' => '#1d5e66',
		'grey' => '#696969',
	];

	/**
	 * The share of the hue in a status badge's fallback text; the rest is the ink.
	 */
	private const STATUS_HUE_SHARE = 0.65;

	/**
	 * How far a status tint's lightness moves per step while it is darkened.
	 */
	private const STATUS_TINT_STEP = 0.005;

	/**
	 * A CONTROL_PAIRS background written as the wash Nextcloud paints:
	 * `color-mix(in srgb, var(<token>) <n>%, transparent)` over the
	 * navigation. NcAppNavigationItem draws a selected entry that way since
	 * Nextcloud 34, with the label in `--color-main-text`.
	 */
	private const WASH_PATTERN = '/^color-mix\(in srgb, var\((--[A-Za-z0-9_-]+)\) (\d+)%, (transparent|#[0-9A-Fa-f]{6})\)$/';

	/**
	 * The `:root` twin of the system-dark `body` scope.
	 *
	 * An alias resolves where it is declared: `public-bridge.css` maps the
	 * component roles on `:root` (`--utrecht-document-background-color:
	 * var(--nldesign-color-background)`), so dark values declared on `body`
	 * alone never reach them. Nextcloud puts the theme choice on `body`, so
	 * `:root` asks for it through `:has()`. Wrapped in the forgiving `:is()`,
	 * a browser without `:has()` drops only this selector and keeps the
	 * `body` one beside it.
	 */
	private const ROOT_SYSTEM_DARK = ':root:is(:not(:has(> body:is([data-theme-light], [data-theme-dark], '
		. '[data-theme-light-highcontrast], [data-theme-dark-highcontrast]))))';

	/**
	 * The `:root` twin of the explicit dark choice (see {@see self::ROOT_SYSTEM_DARK}).
	 */
	private const ROOT_CHOSEN_DARK = ':root:is(:has(> body[data-theme-dark]), :has(> body[data-themes*=dark]))';

	/**
	 * The guaranteed-passing near-white snap value (matches NC's own dark
	 * theme main-text colour, `DarkTheme::getCSSVariables()`).
	 */
	private const NEAR_WHITE = '#EBEBEB';

	/**
	 * The guaranteed-passing near-black snap value (matches NC's own dark
	 * theme main-background colour).
	 */
	private const NEAR_BLACK = '#111111';

	/**
	 * The highest relative luminance a dark page background may have, and the
	 * lightness it is pulled down to when it has more.
	 *
	 * Inverting a light value's lightness only lands dark when the light value
	 * was light. A set without its own `--nldesign-color-background` takes the
	 * manifest's theming `background_color` instead (see
	 * {@see self::resolveLightDeclarations()}), which is Nextcloud's header and
	 * login colour and often a mid-tone: vng's #0277BD inverted to #42b1f3, a
	 * bright page in dark mode (thematiq#952). Nextcloud's own dark page has
	 * luminance 0.009; 0.05 leaves every tinted dark page a set already ships
	 * alone. 0.12 lightness is a little above the 0.08 a white page derives
	 * to, so the pulled-down page keeps its hue.
	 */
	private const PAGE_BACKGROUND_MAX_LUMINANCE = 0.05;

	/**
	 * See {@see self::PAGE_BACKGROUND_MAX_LUMINANCE}.
	 */
	private const PAGE_BACKGROUND_DARK_LIGHTNESS = 0.12;

	/**
	 * Bands a set may already paint dark in light mode: the word that names
	 * the band's tokens, and the token that is its surface.
	 *
	 * Inverting every colour turns a dark band light. La Frankendesk's footer
	 * is #1b1b23 with white text; inverted it became #cbcbd6 under a #9e9e9e
	 * label, 1.67:1, and every other footer foreground followed it down
	 * (thematiq#1021). A band whose surface is already as dark as a dark page
	 * (see {@see self::PAGE_BACKGROUND_MAX_LUMINANCE}) is already dark-mode
	 * ready, so none of its tokens is derived: the dark file leaves them out
	 * and the light values keep applying, the surface and its text together.
	 *
	 * @var array<string, string>
	 */
	private const DARK_BANDS = [
		'footer' => '--nldesign-color-footer-background',
		'header' => '--nldesign-color-header-background',
	];

	/**
	 * Design systems that are never eligible for dark-variant generation:
	 * `none` has no `--nldesign-*` tokens to darken (stock Nextcloud handles
	 * its own dark theme), and `high-contrast` is a AAA set whose purpose
	 * auto-darkening would defeat: the repair here stops at AA 4.5:1. Its
	 * dark variant is hand-written instead (`css/tokens/dark/hoog-contrast.css`,
	 * thematiq#1023), and skipping the design system is what keeps this
	 * service from ever writing over it.
	 *
	 * @var string[]
	 */
	private const SKIPPED_DESIGN_SYSTEMS = ['none', 'high-contrast'];

	/**
	 * The label css/error-contrast.css paints on the error fill, for
	 * `NcChip variant="error"` and `NcButton type="error"` alike. Light mode
	 * leaves it out and gets the stylesheet's white fallback.
	 */
	private const ERROR_LABEL = '--nldesign-component-button-error-color';

	/**
	 * The token each design system maps `--color-error` (the error fill) to,
	 * where a dark variant derives it. lasuite is absent on purpose: its fill
	 * is `--lasuite-color-error-550` from the system's own ramp, which no
	 * token set declares and no dark variant changes, so the white label
	 * keeps reading there. high-contrast ships a hand-written variant.
	 *
	 * @var array<string, string>
	 */
	public const ERROR_FILL_TOKENS = [
		'nldesign' => '--nldesign-color-error',
		'summer-breeze' => '--summer-color-error',
	];

	/**
	 * Maximum outer verify/repair rounds (a fix to one pair's shared token
	 * can perturb another pair sharing that token, e.g. `--nldesign-color-primary`
	 * is the background of one fixed pair and the foreground of another).
	 */
	private const MAX_REPAIR_ROUNDS = 4;

	/**
	 * Maximum binary-search steps per failing pair.
	 */
	private const MAX_BINARY_STEPS = 8;

	/**
	 * The initial lightness step for the binary search, halved each round.
	 */
	private const INITIAL_STEP = 0.25;

	/**
	 * Maximum `var()` hops followed when resolving an alias to a literal.
	 *
	 * Bounded rather than cycle-tracked because the bound is also the answer
	 * to a cycle: a chain that has not reached a literal in this many hops is
	 * not one worth darkening.
	 */
	private const MAX_ALIAS_DEPTH = 8;

	/**
	 * A token whose value is nothing but a single `var()` reference, with an
	 * optional fallback: `var(--tilburg-color-black-txt)` or
	 * `var(--utrecht-x, #333)`.
	 *
	 * Deliberately anchored. A value that merely CONTAINS a `var()` among
	 * other terms (`1px solid var(--x)`, a gradient) is not a colour this
	 * service can derive, and half-substituting one would corrupt it.
	 */
	private const ALIAS_PATTERN = '/^var\(\s*(--[A-Za-z0-9_-]+)\s*(?:,\s*(.+?)\s*)?\)$/';

	/**
	 * Text on a control fill, verified and repaired in the dark variant on top
	 * of {@see ContrastService::check()}'s two brand pairs: normal-size text at
	 * 4.5:1, and the input's border at the 3:1 of a component boundary
	 * (WCAG SC 1.4.11) against the input fill: a dark fill on a dark page
	 * leaves the border as the only edge.
	 *
	 * The hover fill is checked through the component tokens only, which give
	 * it its own label token. `--nldesign-color-button-primary-text` has one
	 * value for both fills, and a derived hover lighter than the rest fill
	 * leaves no single label that clears both (zwolle: white fails the hover,
	 * black fails the rest fill).
	 *
	 * The aliases between these tokens are flattened to literals at
	 * generation time (see {@see self::deriveDarkDeclarations()}), so the
	 * colour tokens and the component tokens that alias them are separate
	 * values and each pair is checked on its own. Without these pairs a white
	 * label clamped to mid-grey #9e9e9e on a light primary fill and shipped at
	 * 1.17:1 in every set (thematiq#938).
	 *
	 * @var array<int, array{fg: string, bg: string, threshold: float}>
	 */
	private const CONTROL_PAIRS = [
		[
			'fg' => '--nldesign-component-textbox-border-color',
			'bg' => '--nldesign-component-textbox-background-color',
			'threshold' => 3.0,
		],
		[
			'fg' => '--nldesign-component-textbox-color',
			'bg' => '--nldesign-component-textbox-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-button-primary-text',
			'bg' => '--nldesign-color-button-primary-background',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-button-primary-action-color',
			'bg' => '--nldesign-component-button-primary-action-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-button-primary-action-hover-color',
			'bg' => '--nldesign-component-button-primary-action-hover-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-badge-color',
			'bg' => '--nldesign-component-badge-background-color',
			'threshold' => 4.5,
		],
		[
			// The count badge in the navigation, where a set gives it a colour
			// of its own (zuiddrecht: white on red). Derived unrepaired, its
			// white number clamped to #9e9e9e on #f43535, 1.45:1.
			'fg' => '--nldesign-component-navigation-badge-color',
			'bg' => '--nldesign-component-navigation-badge-background-color',
			'threshold' => 4.5,
		],
		// Text written straight on the content surface, for a set that gives
		// that surface a colour of its own. The page pairs above check the
		// main background, and a derived surface is not that colour.
		[
			'fg' => '--nldesign-color-text',
			'bg' => '--nldesign-component-content-surface-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-text-muted',
			'bg' => '--nldesign-component-content-surface-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-link',
			'bg' => '--nldesign-component-content-surface-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-status-badge-info-color',
			'bg' => '--nldesign-component-status-badge-info-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-status-badge-success-color',
			'bg' => '--nldesign-component-status-badge-success-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-status-badge-warning-color',
			'bg' => '--nldesign-component-status-badge-warning-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-status-badge-error-color',
			'bg' => '--nldesign-component-status-badge-error-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-status-badge-neutral-color',
			'bg' => '--nldesign-component-status-badge-neutral-background-color',
			'threshold' => 4.5,
		],
		[
			// Nextcloud's own secondary button: overrides.css maps its label
			// to the primary colour and its fill to the primary-light wash.
			'fg' => '--nldesign-color-primary',
			'bg' => '--nldesign-color-primary-light',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-primary',
			'bg' => '--nldesign-color-primary-light-hover',
			'threshold' => 4.5,
		],
		[
			// The light-text step a set declares where its primary misses
			// 4.5:1 on the light primary (theme.css maps Nextcloud's
			// light-text variables to it).
			'fg' => '--nldesign-color-primary-light-text',
			'bg' => '--nldesign-color-primary-light',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-primary-light-text',
			'bg' => '--nldesign-color-primary-light-hover',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-button-secondary-action-color',
			'bg' => '--nldesign-component-button-secondary-action-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-button-secondary-action-color',
			'bg' => '--nldesign-component-button-secondary-action-hover-background-color',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-component-link-color',
			'bg' => '--nldesign-color-background',
			'threshold' => 4.5,
		],
		[
			// The semantic link colour the bridges read directly (utrecht,
			// denhaag): lasuite and frankendesk derived #5956b5 on #141414,
			// 3.00:1 (thematiq#1021).
			'fg' => '--nldesign-color-link',
			'bg' => '--nldesign-color-background',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-link-hover',
			'bg' => '--nldesign-color-background',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-logo-text',
			'bg' => '--nldesign-color-logo-background',
			'threshold' => 4.5,
		],
		[
			// A footer that is light in light mode turns dark, and its text
			// has to follow (a footer that is already dark is left alone, see
			// DARK_BANDS).
			'fg' => '--nldesign-color-footer-text',
			'bg' => '--nldesign-color-footer-background',
			'threshold' => 4.5,
		],
		[
			// The hero band paints the primary colour and names its own
			// foregrounds (css/public-bridge.css): La Frankendesk's title
			// derived to #9e9e9e on a #9c99d7 fill, 1.01:1 (thematiq#1021).
			// A set that names a hero ground of its own (zuiddrecht's light
			// hero) paints the hero there instead: its #111 type derived on
			// the primary sat at 1.1:1 on the darkened ground.
			'fg' => '--nldesign-hero-title-color',
			'bg' => 'var(--nldesign-hero-background-color, var(--nldesign-color-primary))',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-hero-body-color',
			'bg' => 'var(--nldesign-hero-background-color, var(--nldesign-color-primary))',
			'threshold' => 4.5,
		],
		[
			// The footer's bottom band, which public-bridge.css paints as the
			// footer ground mixed 80% with black.
			'fg' => '--nldesign-color-footer-text',
			'bg' => 'color-mix(in srgb, var(--nldesign-color-footer-background) 80%, #000000)',
			'threshold' => 4.5,
		],
		[
			// The primary's text on its hover fill. The fill is the side
			// repaired: a primary repaired against its light wash takes dark
			// text, and a hover kept from the light set (zuiddrecht #234a78)
			// then read 2.2:1 under it.
			'fg' => '--nldesign-color-primary-hover',
			'bg' => '--nldesign-color-primary-text',
			'threshold' => 4.5,
		],
		[
			// The selected navigation entry: Nextcloud 34+ draws a 16% wash
			// of the primary colour over the navigation (22% hovered) with
			// the label in the main text colour. Utrecht's dark text was
			// fine on the page and the wash still needs its own check:
			// conduction-new's #7499de read 4.37:1 on it (thematiq#1051).
			'fg' => '--nldesign-color-text',
			'bg' => 'color-mix(in srgb, var(--nldesign-color-primary) 16%, transparent)',
			'threshold' => 4.5,
		],
		[
			'fg' => '--nldesign-color-text',
			'bg' => 'color-mix(in srgb, var(--nldesign-color-primary) 22%, transparent)',
			'threshold' => 4.5,
		],
		[
			// Summer Breeze paints from its own --summer-* tokens (theme.css
			// maps them onto Nextcloud's variables), so the --nldesign-* pairs
			// above never reach it. These are the pairs its stylesheets paint;
			// tests/Unit/Service/SummerBreezeContrastTest.php measures the
			// committed file against the same list (thematiq#1022).
			'fg' => '--summer-color-primary-text',
			'bg' => '--summer-color-primary',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-primary-text',
			'bg' => '--summer-color-primary-hover',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-primary',
			'bg' => '--summer-color-primary-light',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-primary',
			'bg' => '--summer-color-primary-light-hover',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-primary',
			'bg' => '--summer-color-surface',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-primary',
			'bg' => '--summer-color-background-plain',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-text',
			'bg' => '--summer-color-surface',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-text',
			'bg' => '--summer-color-background-plain',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-text',
			'bg' => '--summer-color-background-hover',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-text-muted',
			'bg' => '--summer-color-surface',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-text-muted',
			'bg' => '--summer-color-background-plain',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-text-muted',
			'bg' => '--summer-color-toggle-track',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-border-input',
			'bg' => '--summer-color-surface',
			'threshold' => 3.0,
		],
		[
			'fg' => '--summer-color-error',
			'bg' => '--summer-color-error-light',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-error',
			'bg' => '--summer-color-surface',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-warning',
			'bg' => '--summer-color-warning-light',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-warning',
			'bg' => '--summer-color-surface',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-success',
			'bg' => '--summer-color-success-light',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-success',
			'bg' => '--summer-color-surface',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-info',
			'bg' => '--summer-color-info-light',
			'threshold' => 4.5,
		],
		[
			'fg' => '--summer-color-info',
			'bg' => '--summer-color-surface',
			'threshold' => 4.5,
		],
	];

	/**
	 * Words that mark a `-color` token as naming a SURFACE rather than the
	 * glyphs drawn on it (see {@see self::isTextClass()}).
	 *
	 * @var string[]
	 */
	private const SURFACE_WORDS = [
		'background',
		'border',
		'outline',
		'fill',
		'shadow',
		'accent',
		'marker',
		'divider',
		'separator',
	];

	/**
	 * The WCAG contrast service (relative-luminance math + colour parsing).
	 *
	 * @var ContrastService
	 */
	private ContrastService $contrast;

	/**
	 * The CSS custom-property parser (also used for dark-block extraction).
	 *
	 * @var CssParserService
	 */
	private CssParserService $parser;

	/**
	 * The app manager for resolving the app's filesystem path.
	 *
	 * @var IAppManager
	 */
	private IAppManager $appManager;

	/**
	 * The logger — every contrast-repair snap and every degrade (unwritable
	 * directory, write failure) is logged as a warning, never an exception.
	 *
	 * @var LoggerInterface
	 */
	private LoggerInterface $logger;

	/**
	 * Where dark variants are written.
	 *
	 * @var RuntimeFileStore
	 */
	private RuntimeFileStore $store;

	/**
	 * Whether a shipped set's dark variant may be (re)written.
	 *
	 * True only when this service is built by hand, which is what
	 * `scripts/generate-dark-variants.php` does at build time: the shipped
	 * dark files are build output, committed with the release and covered by
	 * its signature. Built by the container it is false, so an install never
	 * rewrites a signed file. Rewriting one was the code integrity warning
	 * every regeneration after a generator change used to cause.
	 *
	 * @var bool
	 */
	private bool $mayWriteShipped;

	/**
	 * Constructor.
	 *
	 * @param ContrastService $contrast The WCAG contrast service.
	 * @param CssParserService $parser The CSS custom-property parser.
	 * @param IAppManager $appManager The app manager.
	 * @param LoggerInterface $logger The logger.
	 * @param RuntimeFileStore|null $store Where dark variants are written. Without one, the
	 *                                     app directory itself (build mode, see $mayWriteShipped).
	 */
	public function __construct(
		ContrastService $contrast,
		CssParserService $parser,
		IAppManager $appManager,
		LoggerInterface $logger,
		?RuntimeFileStore $store = null,
	) {
		$this->contrast = $contrast;
		$this->parser = $parser;
		$this->appManager = $appManager;
		$this->logger = $logger;
		$this->mayWriteShipped = ($store === null);
		if ($store === null) {
			$store = new DirectoryRuntimeFileStore(root: $appManager->getAppPath('thematiq'));
		}

		$this->store = $store;
	}//end __construct()

	/**
	 * Whether a set id is an uploaded set rather than a shipped one.
	 *
	 * @param string $setId The token set id.
	 *
	 * @return bool True for a `custom-` id.
	 */
	private function isUploaded(string $setId): bool {
		return str_starts_with($setId, 'custom-');
	}//end isUploaded()

	/**
	 * A set's light stylesheet: an uploaded one from the store, a shipped one from the release.
	 *
	 * @param string $setId The token set id.
	 *
	 * @return string|null The CSS, or null when the set has no stylesheet.
	 */
	private function readTokenCss(string $setId): string|null {
		$name = 'css/tokens/' . $setId . '.css';
		if ($this->isUploaded(setId: $setId) === true) {
			return $this->store->read(name: $name);
		}

		$path = (new AppFilePath())->join(root: $this->appManager->getAppPath('thematiq'), name: $name);
		if ($path === null || is_file($path) === false) {
			return null;
		}

		$css = file_get_contents($path);
		if ($css === false) {
			return null;
		}

		return $css;
	}//end readTokenCss()

	/**
	 * The set and the ancestors it extends, root first, the set itself last.
	 *
	 * @param string $appPath The app root.
	 * @param string $setId The token set id.
	 *
	 * @return array<int, string> The chain; always contains at least the set.
	 *
	 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
	 */
	private function chainOf(string $appPath, string $setId): array {
		return (new ManifestTokenSetChain())->members(appPath: $appPath, setId: $setId);
	}//end chainOf()

	/**
	 * The hand-authored dark blocks of the chain, root first, so a child's own block wins.
	 *
	 * @param string $appPath The app root.
	 * @param string $setId The token set id.
	 *
	 * @return array<string, string> The merged dark-block declarations.
	 */
	private function chainDarkBlocks(string $appPath, string $setId): array {
		$blocks = [];
		foreach ($this->chainOf(appPath: $appPath, setId: $setId) as $member) {
			$css = $this->readTokenCss(setId: $member);
			if ($css !== null) {
				$blocks = array_merge($blocks, $this->parser->parseDarkBlock(css: $css));
			}
		}

		return $blocks;
	}//end chainDarkBlocks()

	/**
	 * The freshness hash of a set's dark file: its own light file, plus its ancestors' when it
	 * extends one, so a parent edit regenerates the child. A set without a parent keeps the
	 * hash of its own file, so existing dark files stay fresh.
	 *
	 * @param string $appPath The app root.
	 * @param string $setId The token set id.
	 * @param string $tokenCss The set's own light stylesheet.
	 *
	 * @return string The `sha256:` hash.
	 */
	private function sourceHash(string $appPath, string $setId, string $tokenCss): string {
		$chain = $this->chainOf(appPath: $appPath, setId: $setId);
		if (count($chain) === 1) {
			return 'sha256:' . hash(algo: 'sha256', data: $tokenCss);
		}

		$data = '';
		foreach ($chain as $member) {
			$data .= $member . "\n" . ($this->readTokenCss(setId: $member) ?? '') . "\n";
		}

		return 'sha256:' . hash(algo: 'sha256', data: $data);
	}//end sourceHash()

	/**
	 * Whether a design system id is eligible for dark-variant generation.
	 *
	 * @param string $designSystemId The design system id.
	 *
	 * @return bool True when eligible.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function isEligible(string $designSystemId): bool {
		return (in_array($designSystemId, self::SKIPPED_DESIGN_SYSTEMS, true) === false);
	}//end isEligible()

	/**
	 * Discover every token set id on disk (shipped and custom), mirroring
	 * {@see TokenSetService::getAvailableTokenSets()}'s filesystem scan.
	 *
	 * @return string[] The discovered token set ids, alphabetically sorted.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function discoverAllSetIds(): array {
		$ids = $this->shippedSetIds(tokensDir: $this->appManager->getAppPath('thematiq') . '/css/tokens');

		foreach ($this->store->listDirectory(directory: 'css/tokens') as $name) {
			$ids[] = basename($name, '.css');
		}

		$ids = array_values(array_unique($ids));
		sort($ids);

		return $ids;
	}//end discoverAllSetIds()

	/**
	 * The ids of the token set files shipped in a directory.
	 *
	 * @param string $tokensDir The shipped token set directory.
	 *
	 * @return array<int, string> The set ids, in directory order.
	 */
	private function shippedSetIds(string $tokensDir): array {
		$ids = [];
		foreach ($this->directoryEntries(directory: $tokensDir) as $file) {
			if (is_file($tokensDir . '/' . $file) === true && str_ends_with($file, '.css') === true) {
				$ids[] = basename($file, '.css');
			}
		}

		return $ids;
	}//end shippedSetIds()

	/**
	 * The entries of a directory, or none when it is not a readable directory.
	 *
	 * @param string $directory The directory.
	 *
	 * @return array<int, string> The entry names.
	 */
	private function directoryEntries(string $directory): array {
		$files = [];
		if (is_dir($directory) === true) {
			$files = scandir($directory);
		}

		if ($files === false) {
			return [];
		}

		return $files;
	}//end directoryEntries()

	/**
	 * Resolve the effective light `--nldesign-*` declarations for a set:
	 * `css/systems/nldesign/defaults.css` layered under `css/tokens/{id}.css`,
	 * with a `theming.background_color` fallback for the UI-contrast pair
	 * when the set declares no explicit background token. Mirrors the
	 * resolution {@see ShippedTokenSetAuditService::resolveDeclarations()}
	 * (and the preview service) already use.
	 *
	 * @param string $appPath The app root path.
	 * @param string $setId The token set id.
	 * @param array<string, mixed> $theming The set's theming metadata (for the background fallback).
	 *
	 * @return array<string, string> The merged declarations.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function resolveLightDeclarations(string $appPath, string $setId, array $theming = []): array {
		$declarations = $this->parser->parseFile(filePath: $appPath . '/css/systems/nldesign/defaults.css');

		// A set that extends another builds on its ancestors' light tokens, root first,
		// the same order TokenSetLayers emits them in, so a delta-only file derives from the whole chain.
		foreach ($this->chainOf(appPath: $appPath, setId: $setId) as $member) {
			$tokenCss = $this->readTokenCss(setId: $member);
			if ($tokenCss !== null) {
				$declarations = array_merge($declarations, ($this->parser->parseDeclarations(content: $tokenCss) ?? []));
			}
		}

		return $this->withBackgroundFallback(declarations: $declarations, theming: $theming);
	}//end resolveLightDeclarations()

	/**
	 * The declarations with the set's theming background, when no explicit background token is declared.
	 *
	 * @param array<string, string> $declarations The merged light declarations.
	 * @param array<string, mixed> $theming The set's theming metadata.
	 *
	 * @return array<string, string> The declarations.
	 */
	private function withBackgroundFallback(array $declarations, array $theming): array {
		if (isset($declarations['--nldesign-color-background']) === false
			&& isset($theming['background_color']) === true
			&& is_string($theming['background_color']) === true
		) {
			$declarations['--nldesign-color-background'] = $theming['background_color'];
		}

		return $declarations;
	}//end withBackgroundFallback()

	/**
	 * Derive the dark declarations for every literal color token in the
	 * supplied light declaration map. Non-color tokens (sizes, radii, fonts,
	 * urls, `var()` aliases) are silently excluded — they inherit the light
	 * layer's value via normal cascade.
	 *
	 * @param array<string, string> $lightDeclarations The effective light declarations.
	 *
	 * @return array<string, string> The derived dark declarations (color tokens only).
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function deriveDarkDeclarations(array $lightDeclarations): array {
		$lightDeclarations = $this->withActionText(lightDeclarations: $lightDeclarations);
		$dark = [];
		$keptBands = $this->darkBands(lightDeclarations: $lightDeclarations);

		foreach ($lightDeclarations as $token => $value) {
			if (str_ends_with($token, '-rgb') === true) {
				// Regenerated after the main pass, from the derived base token.
				continue;
			}

			$darkValue = $this->deriveDarkEntry(token: $token, value: $value, lightDeclarations: $lightDeclarations, keptBands: $keptBands);
			if ($darkValue !== null) {
				$dark[$token] = $darkValue;
			}
		}

		return $this->regenerateRgbCompanions(lightDeclarations: $lightDeclarations, darkDeclarations: $dark);
	}//end deriveDarkDeclarations()

	/**
	 * Derive one token's dark value, or null when the token keeps its light value.
	 *
	 * @param string $token The token name.
	 * @param string $value The token's light value.
	 * @param array<string, string> $lightDeclarations The effective light declarations.
	 * @param array<int, string> $keptBands The already-dark band words that keep light values.
	 *
	 * @return string|null The dark value, or null to skip the token.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function deriveDarkEntry(string $token, string $value, array $lightDeclarations, array $keptBands): ?string {
		if ($this->isInBand(token: $token, bands: $keptBands) === true) {
			// An already-dark band keeps its light values (DARK_BANDS).
			return null;
		}

		// An ALIAS must be resolved here, not left to the cascade.
		//
		// `--utrecht-document-color: var(--tilburg-color-black-txt)` is
		// declared on `:root`, so the substitution happens AT `:root`, with
		// `:root`'s light value. This file's dark block sits on `body` — a
		// descendant — so darkening the target token there cannot reach an
		// alias already resolved one level up: body simply inherits the
		// light literal. Measured on a live portal: 51% of pixels changed
		// in dark mode while every text token stayed light-mode dark,
		// leaving a heading at contrast 1.06 against its own band.
		//
		// So aliases are flattened to literals at generation time. The cost
		// is that a runtime override of the TARGET token no longer
		// propagates through this alias in dark mode; the alternative is a
		// dark mode that only ever half-applies.
		$literal = $this->resolveAlias(value: $value, declarations: $lightDeclarations);

		// Null when unparseable (gradient, keyword, size, font stack, url(), an alias chain with no literal at the end).
		return $this->deriveDarkValue(token: $token, lightValue: $literal, context: $lightDeclarations);
	}//end deriveDarkEntry()

	/**
	 * The bands of {@see self::DARK_BANDS} whose surface is already dark in
	 * the light declarations.
	 *
	 * @param array<string, string> $lightDeclarations The effective light declarations.
	 *
	 * @return array<int, string> The band words, e.g. `['footer']`.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function darkBands(array $lightDeclarations): array {
		$bands = [];
		foreach (self::DARK_BANDS as $band => $surface) {
			if (isset($lightDeclarations[$surface]) === false) {
				continue;
			}

			$literal = $this->resolveAlias(value: $lightDeclarations[$surface], declarations: $lightDeclarations);
			$rgb = $this->contrast->parseColor(value: $literal);
			if ($rgb !== null && $this->luminanceOf(rgb: $rgb) <= self::PAGE_BACKGROUND_MAX_LUMINANCE) {
				$bands[] = $band;
			}
		}

		return $bands;
	}//end darkBands()

	/**
	 * Whether a token belongs to one of the given bands: the band word is a
	 * whole word of its name (`--nldesign-color-footer-text`,
	 * `--frankendesk-footer-link-color`, `--tilburg-footer-color`).
	 *
	 * @param string $token The token name.
	 * @param array<int, string> $bands The band words.
	 *
	 * @return bool True when the token names a part of one of the bands.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function isInBand(string $token, array $bands): bool {
		foreach ($bands as $band) {
			// The header band is the app bar only (`--nldesign-color-header-*`): a
			// table header or a column header is a surface of the page, not of the bar.
			$pattern = '/-' . preg_quote($band, '/') . '(-|$)/';
			if ($band === 'header') {
				$pattern = '/-color-header(-|$)/';
			}

			if (preg_match($pattern, $token) === 1) {
				return true;
			}
		}

		return false;
	}//end isInBand()

	/**
	 * Derive the dark value of one colour literal, as the generated dark
	 * stylesheets do, so the token editor and the generator never disagree.
	 *
	 * The dark channels come from the opaque colour; a translucent light value
	 * keeps its alpha, so an overlay stays an overlay in dark mode.
	 *
	 * @param string $token The token name (decides text-class or surface-class).
	 * @param string $lightValue The light colour literal.
	 * @param array<string, string> $context The light declarations around it, for the brand-primary exception.
	 *
	 * @return string|null The dark hex value, or null when the value is not a colour literal.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-colour-token-has-an-optional-dark-value
	 */
	public function deriveDarkValue(string $token, string $lightValue, array $context = []): ?string {
		$rgba = $this->contrast->parseColorWithAlpha(value: $lightValue);
		if ($rgba === null) {
			return null;
		}

		return $this->deriveColorToken(token: $token, rgb: [$rgba[0], $rgba[1], $rgba[2]], lightDeclarations: $context)
			. $this->alphaSuffix(alpha: $rgba[3]);
	}//end deriveDarkValue()

	/**
	 * Follow a `var()` alias chain to the literal it ends at.
	 *
	 * Returns the value unchanged when it is already a literal, when it is not
	 * a bare alias, or when the chain cannot be resolved — every caller then
	 * asks {@see ContrastService::parseColor()} the same question it would have
	 * asked anyway, so an unresolvable alias degrades to "not a colour" rather
	 * than to a wrong colour.
	 *
	 * A `var(--x, #fff)` fallback is used only when `--x` is absent from the
	 * set, which mirrors what the browser does with it.
	 *
	 * @param string $value The declaration's raw value.
	 * @param array<string, string> $declarations The full light declaration map.
	 * @param int $depth The current hop count (internal).
	 *
	 * @return string The resolved literal, or the input when it does not resolve.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function resolveAlias(string $value, array $declarations, int $depth = 0): string {
		if ($depth >= self::MAX_ALIAS_DEPTH) {
			return $value;
		}

		$next = $this->aliasHop(value: $value, declarations: $declarations);
		if ($next === null) {
			return $value;
		}

		return $this->resolveAlias(value: $next, declarations: $declarations, depth: ($depth + 1));
	}//end resolveAlias()

	/**
	 * The value one `var()` hop points at: the target's declaration, else the fallback.
	 *
	 * @param string $value The declaration's raw value.
	 * @param array<string, string> $declarations The full light declaration map.
	 *
	 * @return string|null The next value to resolve, or null when the value is not an alias that resolves.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function aliasHop(string $value, array $declarations): ?string {
		$matches = [];
		if (preg_match(self::ALIAS_PATTERN, trim($value), $matches) !== 1) {
			return null;
		}

		if (isset($declarations[$matches[1]]) === true) {
			return $declarations[$matches[1]];
		}

		$fallback = ($matches[2] ?? '');
		if ($fallback === '') {
			return null;
		}

		return $fallback;
	}//end aliasHop()

	/**
	 * Derive one color token's dark value.
	 *
	 * @param string $token The token name.
	 * @param array{0:int,1:int,2:int} $rgb The token's light RGB value.
	 * @param array<string, string> $lightDeclarations The full light declaration map (for the brand-primary exception).
	 *
	 * @return string The derived dark hex value.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function deriveColorToken(string $token, array $rgb, array $lightDeclarations): string {
		if ($this->keepsLightValue(token: $token, lightDeclarations: $lightDeclarations) === true) {
			return $this->rgbToHex(rgb: $rgb);
		}

		[$hue, $darkSaturation, $darkLightness] = $this->darkHsl(token: $token, hsl: $this->rgbToHsl(rgb: $rgb));

		$darkRgb = $this->hslToRgb(hsl: [$hue, $darkSaturation, $darkLightness]);

		if ($token === '--nldesign-color-background'
			&& $this->luminanceOf(rgb: $darkRgb) > self::PAGE_BACKGROUND_MAX_LUMINANCE
		) {
			$darkRgb = $this->hslToRgb(hsl: [$hue, $darkSaturation, self::PAGE_BACKGROUND_DARK_LIGHTNESS]);
		}

		return $this->rgbToHex(rgb: $darkRgb);
	}//end deriveColorToken()

	/**
	 * Whether a colour token keeps its light value on dark because its pair already passes there.
	 *
	 * Brand primary exception: the gemeente brand colour already works on dark, so the light
	 * value stays untouched. The same exception holds for the action colour, on its own pair.
	 *
	 * @param string $token The token name.
	 * @param array<string, string> $lightDeclarations The light declarations.
	 *
	 * @return bool True when the light value is kept.
	 */
	private function keepsLightValue(string $token, array $lightDeclarations): bool {
		if ($this->isBrandPrimaryToken(token: $token) === true) {
			return $this->brandPrimaryPasses(lightDeclarations: $lightDeclarations);
		}

		return in_array($token, self::ACTION_TOKENS, true) === true && $this->actionPasses(lightDeclarations: $lightDeclarations) === true;
	}//end keepsLightValue()

	/**
	 * The dark hue, saturation and lightness of a light colour: lightness inverted (text kept
	 * within a readable band), background-class surfaces desaturated to avoid neon walls.
	 *
	 * @param string $token The token name.
	 * @param array{0: float, 1: float, 2: float} $hsl The light colour's hue, saturation and lightness.
	 *
	 * @return array{0: float, 1: float, 2: float} The dark hue, saturation and lightness.
	 */
	private function darkHsl(string $token, array $hsl): array {
		[$hue, $saturation, $lightness] = $hsl;
		$invertedL = (1.0 - $lightness);

		if ($this->isTextClass(token: $token) === true) {
			return [$hue, $saturation, $this->clamp(value: $invertedL, min: 0.62, max: 0.92)];
		}

		return [$hue, ($saturation * 0.9), (0.08 + (0.84 * $invertedL))];
	}//end darkHsl()

	/**
	 * WCAG relative luminance, read off the contrast ratio against black:
	 * (L + 0.05) / 0.05.
	 *
	 * @param array{0:int,1:int,2:int} $rgb The colour.
	 *
	 * @return float The relative luminance.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function luminanceOf(array $rgb): float {
		return (($this->contrast->ratio(first: $rgb, second: [0, 0, 0]) * 0.05) - 0.05);
	}//end luminanceOf()

	/**
	 * The light declarations with a text for the action colour, when a set
	 * declares the colour and no text of its own.
	 *
	 * The light stylesheets read `var(--nldesign-color-action-text,
	 * var(--nldesign-color-primary-text))`. Without this the dark file would
	 * hold an action colour and leave its text to the dark primary text, a
	 * colour nobody checked against it.
	 *
	 * @param array<string, string> $lightDeclarations The effective light declarations.
	 *
	 * @return array<string, string> The declarations, with `--nldesign-color-action-text` when an action colour needs one.
	 *
	 * @spec openspec/specs/dark-mode/spec.md#requirement-the-action-colour-is-treated-as-the-primary-in-a-dark-variant
	 */
	private function withActionText(array $lightDeclarations): array {
		if (isset($lightDeclarations['--nldesign-color-action']) === false
			|| isset($lightDeclarations['--nldesign-color-action-text']) === true
			|| isset($lightDeclarations['--nldesign-color-primary-text']) === false
		) {
			return $lightDeclarations;
		}

		$lightDeclarations['--nldesign-color-action-text'] = $this->resolveAlias(
			value: $lightDeclarations['--nldesign-color-primary-text'],
			declarations: $lightDeclarations
		);

		return $lightDeclarations;
	}//end withActionText()

	/**
	 * Whether the light action colour and its text already reach 4.5:1: the
	 * condition for keeping the action colour as it is in dark.
	 *
	 * @param array<string, string> $lightDeclarations The full light declaration map.
	 *
	 * @return bool True when the pair passes. False when it fails or cannot be measured:
	 *              an action colour is a choice a set made on purpose, so it is only
	 *              kept on evidence.
	 *
	 * @spec openspec/specs/dark-mode/spec.md#requirement-the-action-colour-is-treated-as-the-primary-in-a-dark-variant
	 */
	private function actionPasses(array $lightDeclarations): bool {
		$background = ($lightDeclarations['--nldesign-color-action'] ?? null);
		$foreground = ($lightDeclarations['--nldesign-color-action-text'] ?? null);
		if ($background === null || $foreground === null) {
			return false;
		}

		$ratio = $this->contrast->measure(
			foreground: $this->resolveAlias(value: $foreground, declarations: $lightDeclarations),
			background: $this->resolveAlias(value: $background, declarations: $lightDeclarations)
		);

		return ($ratio !== null && $ratio >= 4.5);
	}//end actionPasses()

	/**
	 * Whether a token is the brand-primary token or its hover variant (the
	 * only tokens eligible for the "keep the light value" exception).
	 *
	 * @param string $token The token name.
	 *
	 * @return bool True for `--nldesign-color-primary` or `--nldesign-color-primary-hover`.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function isBrandPrimaryToken(string $token): bool {
		// The text on primary stays with it: a kept primary under a remapped grey text fell to 2.2:1.
		return in_array($token, ['--nldesign-color-primary', '--nldesign-color-primary-hover', '--nldesign-color-primary-text'], true);
	}//end isBrandPrimaryToken()

	/**
	 * Whether the light `--nldesign-color-primary` / `-primary-text` pair
	 * already passes WCAG AA 4.5:1 — the brand-primary exception condition.
	 *
	 * @param array<string, string> $lightDeclarations The full light declaration map.
	 *
	 * @return bool True when the light pair already passes (or cannot be evaluated;
	 *              an unevaluated pair is treated as "does not obviously fail", so the
	 *              original brand colour is preserved by default).
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function brandPrimaryPasses(array $lightDeclarations): bool {
		$background = ($lightDeclarations['--nldesign-color-primary'] ?? null);
		$foreground = ($lightDeclarations['--nldesign-color-primary-text'] ?? null);
		if ($background === null || $foreground === null) {
			return true;
		}

		$ratio = $this->contrast->measure(foreground: $foreground, background: $background);
		if ($ratio === null) {
			return true;
		}

		return ($ratio >= 4.5);
	}//end brandPrimaryPasses()

	/**
	 * Whether a token name is text-class (its dark value must land LIGHT)
	 * as opposed to background-class (its dark value must land DARK).
	 *
	 * TWO conventions, because the sets use two.
	 *
	 * `--nldesign-*` names the role in the word: anything with "text" as a
	 * whole word (`-text`, `-text-error`, the bare `--nldesign-color-text`) is
	 * text-class. A word that merely starts with it (`textbox`) is not.
	 *
	 * The utrecht and municipal families instead name the SURFACE and leave the
	 * text case unmarked: `--utrecht-document-background-color` is a surface,
	 * `--utrecht-document-color` and `--utrecht-heading-1-color` are the text on
	 * it. Reading only the first convention put every one of those in the
	 * background class, so the tokens that paint body copy were darkened
	 * towards black exactly like the surfaces behind them.
	 *
	 * So a name ending in `-color` is text-class unless a preceding word says
	 * otherwise — `background`, `border`, `outline`, `fill`, `shadow`,
	 * `accent`, `marker` all name something that is not the glyphs.
	 *
	 * See the class docblock for why this does not reuse {@see TokenRegistry}.
	 *
	 * @param string $token The token name.
	 *
	 * @return bool True when the token is text-class.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function isTextClass(string $token): bool {
		// "text" as a whole word of the name: `textbox` and `textarea` name a
		// control, and its `-background-color` is a surface (thematiq#938).
		if (preg_match('/(^|-)text(-|$)/', $token) === 1) {
			return true;
		}

		if (str_ends_with($token, '-color') === false) {
			return false;
		}

		foreach (self::SURFACE_WORDS as $word) {
			if (str_contains($token, $word) === true) {
				return false;
			}
		}

		return true;
	}//end isTextClass()

	/**
	 * Regenerate `--{base}-rgb` companion declarations from their already-derived
	 * base token, for every `-rgb` key present in the light declarations.
	 *
	 * @param array<string, string> $lightDeclarations The light declarations (to find which `-rgb` keys exist).
	 * @param array<string, string> $darkDeclarations The derived dark declarations so far.
	 *
	 * @return array<string, string> The dark declarations with `-rgb` companions added.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function regenerateRgbCompanions(array $lightDeclarations, array $darkDeclarations): array {
		foreach (array_keys($lightDeclarations) as $token) {
			$companion = $this->rgbCompanion(token: (string)$token, darkDeclarations: $darkDeclarations);
			if ($companion !== null) {
				$darkDeclarations[$token] = $companion;
			}
		}

		return $darkDeclarations;
	}//end regenerateRgbCompanions()

	/**
	 * The dark `r, g, b` value of an `-rgb` companion token, from the dark value of the colour it repeats.
	 *
	 * @param string $token The light set's token.
	 * @param array<string, string> $darkDeclarations The dark declarations.
	 *
	 * @return string|null Null when the token is no companion, or its colour has no readable dark value.
	 */
	private function rgbCompanion(string $token, array $darkDeclarations): ?string {
		$baseToken = substr($token, 0, -4);
		if (str_ends_with($token, '-rgb') === false || isset($darkDeclarations[$baseToken]) === false) {
			return null;
		}

		$rgb = $this->contrast->parseColor(value: $darkDeclarations[$baseToken]);
		if ($rgb === null) {
			return null;
		}

		return $rgb[0] . ', ' . $rgb[1] . ', ' . $rgb[2];
	}//end rgbCompanion()

	/**
	 * Run the WCAG verification/repair loop over a candidate dark
	 * declaration map. Every evaluable {@see ContrastService::check()} pair
	 * that is not protected (hand-authored) is repaired by adjusting the
	 * foreground's lightness away from the background (bounded binary
	 * search); if still failing it snaps to a guaranteed-passing near-white
	 * or near-black value. Protected (hand-authored) tokens are NEVER
	 * adjusted — a failing pair involving one only produces a warning.
	 *
	 * @param array<string, string> $declarations The candidate dark declarations.
	 * @param string[] $protectedTokens Token names that MUST NOT be rewritten (hand-authored overrides).
	 * @param array<int, array{fg: string, bg: string, threshold: float}>|null $pairs The pairs to verify instead of
	 *                                                                                the brand pairs and {@see self::CONTROL_PAIRS};
	 *                                                                                the editor's overrides pass Nextcloud's own
	 *                                                                                names (OverridesCssBuilder::DARK_PAIRS).
	 *
	 * The (possibly repaired) declarations and the final warning list.
	 *
	 * @return array{declarations: array<string, string>, warnings: array<int, array<string, mixed>>}
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function verifyAndRepair(array $declarations, array $protectedTokens = [], ?array $pairs = null): array {
		$protected = array_flip($protectedTokens);

		for ($round = 0; $round < self::MAX_REPAIR_ROUNDS; $round++) {
			$repaired = $this->repairFailing(declarations: $declarations, protected: $protected, pairs: $pairs);
			if ($repaired === null) {
				break;
			}

			$declarations = $repaired;
		}

		return [
			'declarations' => $declarations,
			'warnings' => $this->failingPairs(declarations: $declarations, pairs: $pairs),
		];
	}//end verifyAndRepair()

	/**
	 * One repair round over the pairs that fail now and name no protected token.
	 *
	 * @param array<string, string> $declarations The candidate dark declarations.
	 * @param array<string, int> $protected Protected token names as keys.
	 * @param array<int, array{fg: string, bg: string, threshold: float}>|null $pairs The pairs to verify, or null for the default set.
	 *
	 * @return array<string, string>|null The repaired declarations, or null when no pair still failed.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function repairFailing(array $declarations, array $protected, ?array $pairs): ?array {
		$warnings = $this->failingPairs(declarations: $declarations, pairs: $pairs);

		return $this->repairRound(
			declarations: $declarations,
			warnings: $this->repairableWarnings(warnings: $warnings, protected: $protected)
		);
	}//end repairFailing()

	/**
	 * The failing pairs the repair may rewrite: evaluated, and naming no protected token.
	 *
	 * A hand-authored (protected) failure stays a warning and is never rewritten.
	 *
	 * @param array<int, array<string, mixed>> $warnings The failing pairs of this round.
	 * @param array<string, int> $protected Protected token names as keys.
	 *
	 * @return array<int, array<string, mixed>> The repairable pairs, in order.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function repairableWarnings(array $warnings, array $protected): array {
		$repairable = [];
		foreach ($warnings as $warning) {
			if (($warning['unevaluated'] ?? false) === true) {
				continue;
			}

			[$fgName, $bgName] = $this->splitPairLabel(label: $warning['pair']);
			if (isset($protected[$fgName]) === false && isset($protected[$bgName]) === false) {
				$repairable[] = $warning;
			}
		}

		return $repairable;
	}//end repairableWarnings()

	/**
	 * Repair each failing pair once, in order.
	 *
	 * @param array<string, string> $declarations The candidate dark declarations.
	 * @param array<int, array<string, mixed>> $warnings The repairable pairs.
	 *
	 * @return array<string, string>|null The repaired declarations, or null when no pair still failed.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function repairRound(array $declarations, array $warnings): ?array {
		$fixableFound = false;
		foreach ($warnings as $warning) {
			$repaired = $this->repairPair(declarations: $declarations, warning: $warning);
			if ($repaired !== null) {
				$declarations = $repaired;
				$fixableFound = true;
			}
		}

		if ($fixableFound === false) {
			return null;
		}

		return $declarations;
	}//end repairRound()

	/**
	 * Repair one failing pair's foreground.
	 *
	 * An earlier repair in the same round may already have fixed the pair through a shared
	 * foreground, so the pair is measured again first; repairing it again would overshoot.
	 *
	 * @param array<string, string> $declarations The candidate dark declarations.
	 * @param array<string, mixed> $warning The failing pair.
	 *
	 * @return array<string, string>|null The declarations with the foreground repaired, or null when the pair passes.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function repairPair(array $declarations, array $warning): ?array {
		[$fgName, $bgName] = $this->splitPairLabel(label: $warning['pair']);
		$against = [
			'background' => (string)$this->pairBackground(declarations: $declarations, token: $bgName),
			'threshold' => $warning['threshold'],
		];
		if ($this->pairPasses(declarations: $declarations, fgName: $fgName, against: $against) === true) {
			return null;
		}

		$declarations[$fgName] = $this->repairForeground(fgValue: $declarations[$fgName], against: $against);

		return $declarations;
	}//end repairPair()

	/**
	 * Whether a pair's foreground meets its threshold against the background, measured now.
	 *
	 * @param array<string, string> $declarations The candidate dark declarations.
	 * @param string $fgName The foreground token name.
	 * @param array{background: string, threshold: float} $against The background value and the threshold.
	 *
	 * @return bool True when the measured ratio meets the threshold.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function pairPasses(array $declarations, string $fgName, array $against): bool {
		$ratio = $this->contrast->measure(
			foreground: $declarations[$fgName],
			background: $against['background'],
			page: ($declarations['--nldesign-color-background'] ?? null)
		);

		return $ratio !== null && $ratio >= $against['threshold'];
	}//end pairPasses()

	/**
	 * The failing pairs of a dark declaration map: {@see ContrastService::check()}'s
	 * brand pairs, then every {@see self::CONTROL_PAIRS} entry present in the map,
	 * in the same warning shape and pair-label format.
	 *
	 * @param array<string, string> $declarations The dark declarations.
	 * @param array<int, array{fg: string, bg: string, threshold: float}>|null $pairs The pairs to measure, or null for
	 *                                                                                the brand pairs plus CONTROL_PAIRS.
	 *
	 * @return array<array{pair: string, ratio: float|null, threshold: float, level: string, unevaluated?: bool}> The warnings.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function failingPairs(array $declarations, ?array $pairs = null): array {
		$warnings = [];
		if ($pairs === null) {
			$warnings = $this->contrast->check(declarations: $declarations);
			$pairs = self::CONTROL_PAIRS;
		}

		foreach ($pairs as $pair) {
			$warning = $this->pairWarning(pair: $pair, declarations: $declarations);
			if ($warning !== null) {
				$warnings[] = $warning;
			}
		}

		return $warnings;
	}//end failingPairs()

	/**
	 * The warning for one pair: it fails, or it cannot be evaluated; null when it passes or is not declared.
	 *
	 * @param array{fg: string, bg: string, threshold: float} $pair The pair.
	 * @param array<string, string> $declarations The declarations.
	 *
	 * @return array<string, mixed>|null The warning, or null.
	 */
	private function pairWarning(array $pair, array $declarations): ?array {
		$foreground = ($declarations[$pair['fg']] ?? null);
		$background = $this->pairBackground(declarations: $declarations, token: $pair['bg']);
		if ($foreground === null || $background === null) {
			return null;
		}

		$ratio = $this->contrast->measure(
			foreground: $foreground,
			background: $background,
			page: ($declarations['--nldesign-color-background'] ?? null)
		);

		return $this->contrast->ratioWarning(pair: $pair, ratio: $ratio);
	}//end pairWarning()

	/**
	 * The CONTROL_PAIRS fills that are transparent in light and absent from
	 * the dark declarations.
	 *
	 * @param array<string, string> $light The light declarations.
	 * @param array<string, string> $dark The dark declarations so far.
	 *
	 * @return array<int, string> The fill token names.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function transparentFills(array $light, array $dark): array {
		$fills = [];
		foreach (array_unique(array_column(self::CONTROL_PAIRS, 'bg')) as $fill) {
			if (isset($dark[$fill]) === true || isset($light[$fill]) === false) {
				continue;
			}

			if ($this->isTransparent(value: $this->resolveAlias(value: $light[$fill], declarations: $light)) === true) {
				$fills[] = $fill;
			}
		}

		return $fills;
	}//end transparentFills()

	/**
	 * The fill a pair's label sits on: the token's value, or the page
	 * background when the fill is `transparent` (a secondary button at rest).
	 *
	 * @param array<string, string> $declarations The dark declarations.
	 * @param string $token The background token.
	 *
	 * @return string|null The colour, or null when the token is absent.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function pairBackground(array $declarations, string $token): ?string {
		$wash = [];
		if (preg_match(self::WASH_PATTERN, $token, $wash) === 1) {
			return $this->washOver(declarations: $declarations, wash: $wash);
		}

		if (str_starts_with($token, 'var(') === true) {
			$resolved = $this->resolveAlias(value: $token, declarations: $declarations);
			if (str_starts_with($resolved, 'var(') === true) {
				return null;
			}

			return $resolved;
		}

		return $this->declaredBackground(declarations: $declarations, token: $token);
	}//end pairBackground()

	/**
	 * A pair's declared background: a transparent fill shows the page, an undeclared page is Nextcloud's own.
	 *
	 * @param array<string, string> $declarations The declarations.
	 * @param string $token The background token.
	 *
	 * @return string|null The background, or null when it is not declared.
	 */
	private function declaredBackground(array $declarations, string $token): ?string {
		$value = ($declarations[$token] ?? null);
		if ($this->isTransparent(value: $value) === true) {
			return ($declarations['--nldesign-color-background'] ?? $value);
		}

		// A set that names no page background draws on Nextcloud's own dark
		// one. Without this its page pairs had nothing to be measured against
		// and were skipped: nora's link shipped at 3.57:1 on that page.
		if ($value === null && $token === '--nldesign-color-background') {
			return self::NEXTCLOUD_DARK_MAIN_BACKGROUND;
		}

		return $value;
	}//end declaredBackground()

	/**
	 * Whether a value is the `transparent` keyword.
	 *
	 * @param string|null $value The value.
	 *
	 * @return bool True for `transparent`, in any case and spacing.
	 */
	private function isTransparent(?string $value): bool {
		return $value !== null && strtolower(trim($value)) === 'transparent';
	}//end isTransparent()

	/**
	 * The colour a share of a token paints over what lies under it:
	 * Nextcloud's dark navigation for `transparent`, else the colour named.
	 *
	 * @param array<string, string> $declarations The dark declarations.
	 * @param array<int, string> $wash The WASH_PATTERN match: the washed token, its share (0 to 100) and
	 *     what it lies over, `transparent` or a hex colour.
	 *
	 * @return string|null The composited hex, or null when the token is absent or not a colour.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function washOver(array $declarations, array $wash): string|null {
		$value = ($declarations[$wash[1]] ?? null);
		if ($value === null) {
			return null;
		}

		$top = $this->contrast->parseColor(value: $value);
		if ($this->isTransparent(value: $wash[3]) === true) {
			$wash[3] = self::NEXTCLOUD_DARK_MAIN_BACKGROUND;
		}

		$ground = $this->contrast->parseColor(value: $wash[3]);
		if ($top === null || $ground === null) {
			return null;
		}

		return $this->blend(top: $top, under: $ground, share: ((int)$wash[2] / 100));
	}//end washOver()

	/**
	 * One colour laid over another at a share, as hex.
	 *
	 * @param array<int, int|float> $top The top colour.
	 * @param array<int, int|float> $under The colour under it.
	 * @param float|int $share The top colour's share, 0 to 1.
	 *
	 * @return string The blend.
	 */
	private function blend(array $top, array $under, float|int $share): string {
		$channels = [];
		foreach ([0, 1, 2] as $i) {
			$channels[] = (int)round(($top[$i] * $share) + ($under[$i] * (1 - $share)));
		}

		return sprintf('#%02x%02x%02x', $channels[0], $channels[1], $channels[2]);
	}//end blend()

	/**
	 * Split a `ContrastService::check()` pair label ("fg vs bg") back into
	 * its two token names.
	 *
	 * @param string $label The pair label, e.g. "--nldesign-color-primary-text vs --nldesign-color-primary".
	 *
	 * @return array{0: string, 1: string} The [foreground, background] token names.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function splitPairLabel(string $label): array {
		$parts = explode(' vs ', $label, 2);

		return [($parts[0] ?? ''), ($parts[1] ?? '')];
	}//end splitPairLabel()

	/**
	 * Repair a failing foreground/background pair: binary-search the
	 * foreground's lightness away from the background (bounded iteration,
	 * step halving from {@see self::INITIAL_STEP}); if no candidate in the
	 * search passes, snap to whichever of near-white/near-black yields the
	 * higher ratio and log a warning naming the pair and the snap.
	 *
	 * @param string $fgValue The current foreground value.
	 * @param array{background: string, threshold: float} $against The background value (never modified here)
	 *     and the AA threshold this pair must reach.
	 *
	 * @return string The repaired (or snapped) foreground hex value.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function repairForeground(string $fgValue, array $against): string {
		$fgRgb = $this->contrast->parseColor(value: $fgValue);
		$bgRgb = $this->contrast->parseColor(value: $against['background']);
		if ($fgRgb === null || $bgRgb === null) {
			// Unevaluated — nothing literal to adjust.
			return $fgValue;
		}

		$hsl = $this->rgbToHsl(rgb: $fgRgb);
		// The direction steps away from the background: up when the foreground is already the lighter.
		$direction = (1.0 - (2.0 * (float)($hsl[2] < $this->rgbToHsl(rgb: $bgRgb)[2])));
		$candidateL = $this->passingLightness(hsl: $hsl, goal: ['background' => $bgRgb, 'threshold' => $against['threshold'], 'direction' => $direction]);
		if ($candidateL === null) {
			return $this->snapForeground(bgRgb: $bgRgb, failing: ['threshold' => $against['threshold'], 'original' => $fgValue]);
		}

		return $this->rgbToHex(rgb: $this->hslToRgb(hsl: [$hsl[0], $hsl[1], $candidateL]));
	}//end repairForeground()

	/**
	 * Step a foreground's lightness away from the background, halving the step each time,
	 * until the ratio clears the threshold.
	 *
	 * @param array{0: float, 1: float, 2: float} $hsl The foreground's hue, saturation and lightness.
	 * @param array{background: array<int, int>, threshold: float, direction: float} $goal The background colour,
	 *     the ratio to clear and the direction to step in.
	 *
	 * @return float|null The first passing lightness, or null when none of the steps passes.
	 */
	private function passingLightness(array $hsl, array $goal): ?float {
		[$hue, $saturation, $candidateL] = $hsl;
		$step = self::INITIAL_STEP;

		for ($i = 0; $i < self::MAX_BINARY_STEPS; $i++) {
			$candidateL = $this->clamp(value: ($candidateL + ($goal['direction'] * $step)), min: 0.0, max: 1.0);
			$candidateRgb = $this->hslToRgb(hsl: [$hue, $saturation, $candidateL]);

			if ($this->contrast->ratio(first: $candidateRgb, second: $goal['background']) >= $goal['threshold']) {
				return $candidateL;
			}

			$step = ($step / 2);
		}

		return null;
	}//end passingLightness()

	/**
	 * Snap a foreground to whichever of near-white/near-black passes (or
	 * comes closest to passing) against the background, logging a warning.
	 *
	 * @param array{0:int,1:int,2:int} $bgRgb The background RGB.
	 * @param array{threshold: float, original: string} $failing The AA threshold and the original (failing)
	 *     foreground value, for the log message.
	 *
	 * @return string The snapped hex value.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function snapForeground(array $bgRgb, array $failing): string {
		$whiteRgb = ($this->contrast->parseColor(value: self::NEAR_WHITE) ?? [235, 235, 235]);
		$blackRgb = ($this->contrast->parseColor(value: self::NEAR_BLACK) ?? [17, 17, 17]);

		$whiteRatio = $this->contrast->ratio(first: $whiteRgb, second: $bgRgb);
		$blackRatio = $this->contrast->ratio(first: $blackRgb, second: $bgRgb);

		$chosen = self::NEAR_WHITE;
		if ($blackRatio >= $whiteRatio) {
			$chosen = self::NEAR_BLACK;
		}

		$this->logSnap(failing: $failing, chosen: $chosen);

		return $chosen;
	}//end snapForeground()

	/**
	 * Log that a contrast repair snapped a foreground instead of reaching the threshold.
	 *
	 * @param array{threshold: float, original: string} $failing The AA threshold and the original foreground value.
	 * @param string $chosen The snapped hex value.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function logSnap(array $failing, string $chosen): void {
		$this->logger->warning(
			'NL Design dark-variant contrast repair could not reach {threshold}:1 within the bounded '
			. 'search; snapped {original} to {chosen}.',
			($failing + ['chosen' => $chosen])
		);
	}//end logSnap()

	/**
	 * Load a token set's `design_system` and `theming` metadata, defaulting
	 * to `nldesign`/empty for ids absent from `token-sets.json` (custom
	 * uploads have no manifest entry there and are always `nldesign`).
	 *
	 * @param string $appPath The app root path.
	 * @param string $setId The token set id.
	 *
	 * @return array{design_system: string, theming: array<string, mixed>} The resolved metadata.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function loadSetMeta(string $appPath, string $setId): array {
		foreach ((new TokenSetManifestFile())->entries(appPath: $appPath) as $entry) {
			if (is_array($entry) === true && ($entry['id'] ?? null) === $setId) {
				return $this->setMeta(entry: $entry);
			}
		}

		return ['design_system' => 'nldesign', 'theming' => []];
	}//end loadSetMeta()

	/**
	 * A manifest entry's design system and theming block.
	 *
	 * @param array<string, mixed> $entry The manifest entry.
	 *
	 * @return array{design_system: string, theming: array<string, mixed>} The metadata.
	 */
	private function setMeta(array $entry): array {
		$theming = [];
		if (is_array($entry['theming'] ?? null) === true) {
			$theming = $entry['theming'];
		}

		return [
			'design_system' => (string)($entry['design_system'] ?? 'nldesign'),
			'theming' => $theming,
		];
	}//end setMeta()

	/**
	 * Build the full dark CSS content for one token set: derive, apply
	 * hand-authored overrides (which win and are protected from repair),
	 * run the verification loop, emit the `logo_dark` override when present,
	 * and render the dual-scoped file.
	 *
	 * @param string $setId The token set id.
	 *
	 * @return array{css: string, warnings: array<int, array<string, mixed>>}|null
	 *                                                                             The rendered CSS + warnings, or null when the set is ineligible or
	 *                                                                             has no source file.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function generateForSet(string $setId): ?array {
		$appPath = $this->appManager->getAppPath('thematiq');
		$meta = $this->loadSetMeta(appPath: $appPath, setId: $setId);

		$tokenCss = $this->eligibleTokenCss(setId: $setId, meta: $meta);
		if ($tokenCss === null) {
			return null;
		}

		$run = $this->buildDarkRun(appPath: $appPath, setId: $setId, meta: $meta);

		$repaired = $this->repairedDarkPalette(run: $run, merged: $this->mergedDarkPalette(run: $run));

		$sourceHash = $this->sourceHash(appPath: $appPath, setId: $setId, tokenCss: $tokenCss);
		$css = $this->renderDarkCss(setId: $setId, declarations: $repaired['declarations'], sourceHash: $sourceHash);

		return ['css' => $css, 'warnings' => $repaired['warnings']];
	}//end generateForSet()

	/**
	 * Read a set's token CSS when its design system is eligible for dark mode.
	 *
	 * @param string               $setId The token set id.
	 * @param array<string, mixed> $meta  The set's metadata from loadSetMeta().
	 *
	 * @return string|null The token CSS, or null when ineligible or without a source file.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function eligibleTokenCss(string $setId, array $meta): ?string {
		if ($this->isEligible(designSystemId: $meta['design_system']) === false) {
			return null;
		}

		return $this->readTokenCss(setId: $setId);
	}//end eligibleTokenCss()

	/**
	 * Gather the light, derived and override declarations one dark generation run works on.
	 *
	 * @param string               $appPath The app's install path.
	 * @param string               $setId   The token set id.
	 * @param array<string, mixed> $meta    The set's metadata from loadSetMeta().
	 *
	 * @return array<string, mixed> The run: meta, light, derived and overrides.
	 */
	private function buildDarkRun(string $appPath, string $setId, array $meta): array {
		$light = $this->resolveLightDeclarations(appPath: $appPath, setId: $setId, theming: $meta['theming']);
		$derived = $this->withDarkWorkspace(
			light: $light,
			derived: $this->deriveDarkDeclarations(lightDeclarations: $light),
			theming: $meta['theming']
		);
		$run = ['meta' => $meta, 'light' => $light, 'derived' => $derived];
		// The dark values an uploaded file brought (dark-colours-from-a-file) win over the derived
		// ones and are protected from repair, like a hand-authored dark block; the block wins over them.
		$pins = (new DarkPins(store: $this->store, parser: $this->parser))->read(setId: $setId);
		$run['overrides'] = array_merge($pins, $this->chainDarkBlocks(appPath: $appPath, setId: $setId));

		return $run;
	}//end buildDarkRun()

	/**
	 * Pull the dark workspace below Nextcloud's dark cards for a set whose
	 * light page and workspace are one colour, and give the page that colour.
	 *
	 * Applies only when the set declares its workspace as a literal colour,
	 * its theming background is that same colour, and the derived dark
	 * workspace is not darker than Nextcloud's dark cards. See
	 * {@see self::DARK_WORKSPACE}. A set's own dark block still wins over it.
	 *
	 * @param array<string, string> $light The resolved light declarations.
	 * @param array<string, string> $derived The derived dark declarations.
	 * @param array<string, mixed> $theming The set's theming block from token-sets.json.
	 *
	 * @return array<string, string> The derived declarations, with the workspace and page where owed.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function withDarkWorkspace(array $light, array $derived, array $theming): array {
		if ($this->pageSharesWorkspaceColour(light: $light, theming: $theming) === false
			|| $this->darkWorkspaceIsBelowCards(derived: $derived) === true
		) {
			return $derived;
		}

		$derived[self::WORKSPACE_TOKEN] = self::DARK_WORKSPACE;
		$derived['--color-background-plain'] = self::DARK_WORKSPACE;
		$derived['--color-background-plain-text'] = 'var(--color-main-text)';

		return $derived;
	}//end withDarkWorkspace()

	/**
	 * Whether the set declares its workspace as a literal hex colour and its theming page background is that colour.
	 *
	 * @param array<string, string> $light The resolved light declarations.
	 * @param array<string, mixed> $theming The set's theming block from token-sets.json.
	 *
	 * @return bool True when the page and the workspace are one literal colour.
	 */
	private function pageSharesWorkspaceColour(array $light, array $theming): bool {
		$surface = ($light[self::WORKSPACE_TOKEN] ?? null);
		$page = ($theming['background_color'] ?? null);
		if (is_string($surface) === false || is_string($page) === false) {
			return false;
		}

		return preg_match('/^#[0-9A-Fa-f]{6}$/', $surface) === 1 && strtolower($surface) === strtolower($page);
	}//end pageSharesWorkspaceColour()

	/**
	 * Whether the derived dark workspace is missing or darker than Nextcloud's dark cards.
	 *
	 * @param array<string, string> $derived The derived dark declarations.
	 *
	 * @return bool True when the workspace must stay as derived.
	 */
	private function darkWorkspaceIsBelowCards(array $derived): bool {
		$darkSurface = ($derived[self::WORKSPACE_TOKEN] ?? null);
		$cards = $this->contrast->parseColor(value: self::NEXTCLOUD_DARK_MAIN_BACKGROUND);
		$dark = null;
		if (is_string($darkSurface) === true) {
			$dark = $this->contrast->parseColor(value: $darkSurface);
		}

		return $cards === null || $dark === null || $this->luminanceOf(rgb: $dark) < $this->luminanceOf(rgb: $cards);
	}//end darkWorkspaceIsBelowCards()

	/**
	 * The derived dark values with the set's own dark values on top, the
	 * error label, and the dark logo when the set has one.
	 *
	 * @param array<string, mixed> $run The set's meta, light, derived and override declarations.
	 *
	 * @return array<string, string> The merged dark declarations.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function mergedDarkPalette(array $run): array {
		$merged = $this->withErrorLabel(
			declarations: array_merge($run['derived'], $run['overrides']),
			designSystemId: $run['meta']['design_system'],
			protectedTokens: array_keys($run['overrides'])
		);

		$logoDark = ($run['meta']['theming']['logo_dark'] ?? null);
		if (is_string($logoDark) === true) {
			$merged['--nldesign-logo-url'] = "url('" . $this->relativeDarkLogoPath(logoDarkPath: $logoDark) . "')";
		}

		return $merged;
	}//end mergedDarkPalette()

	/**
	 * Repair the merged dark declarations, then check the error label again
	 * against the fill that ships, sorted by token name.
	 *
	 * A fill that is transparent in light (a secondary button at rest) is
	 * not a colour, so it derives nothing; its label still has to read on
	 * the page it shows. It joins the repair as `transparent` and leaves
	 * before rendering, so the light value keeps applying (thematiq#969).
	 *
	 * @param array<string, mixed> $run The set's meta, light and override declarations.
	 * @param array<string, string> $merged The merged dark declarations.
	 *
	 * @return array{declarations: array<string, string>, warnings: array<int, mixed>} The repaired palette.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function repairedDarkPalette(array $run, array $merged): array {
		$transparentFills = $this->transparentFills(light: $run['light'], dark: $merged);
		$merged = array_merge($merged, array_fill_keys($transparentFills, 'transparent'));

		$protected = array_keys($run['overrides']);
		$system = $run['meta']['design_system'];
		$repaired = $this->verifyAndRepair(declarations: $merged, protectedTokens: $protected);
		// The repair may move the error fill itself (summer-breeze repairs
		// --summer-color-error as text on its surface), so the label is
		// checked again against the fill that ships.
		$repaired['declarations'] = $this->withErrorLabel(declarations: $repaired['declarations'], designSystemId: $system, protectedTokens: $protected);
		foreach ($transparentFills as $fill) {
			unset($repaired['declarations'][$fill]);
		}

		$repaired['declarations'] = $this->withStatusTints(declarations: $repaired['declarations'], protectedTokens: $protected);
		ksort($repaired['declarations']);

		return $repaired;
	}//end repairedDarkPalette()

	/**
	 * Darken each status tint until a badge's text reads on it at AA.
	 *
	 * The badge text checked is the one that fails first: the fallback mix of
	 * the hue into the dark ink ({@see self::STATUS_HUES}), and the set's own
	 * pill text when it names one. Only lightness moves, so the tint keeps its
	 * hue. A tint the set authors in its own dark block is never rewritten, and
	 * a tint or ink that is not a plain hex colour is left alone.
	 *
	 * @param array<string, string> $declarations The repaired dark declarations.
	 * @param array<int, string> $protectedTokens Tokens the set authored in its dark block.
	 *
	 * @return array<string, string> The declarations, with every status tint at AA for its badge text.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function withStatusTints(array $declarations, array $protectedTokens = []): array {
		foreach (array_keys(self::STATUS_HUES) as $hue) {
			$token = '--nl-color-' . $hue . '-light';
			if (in_array($token, $protectedTokens, true) === true) {
				continue;
			}

			$darkened = $this->darkenedStatusTint(hue: $hue, declarations: $declarations);
			if ($darkened !== null) {
				$declarations[$token] = $darkened;
			}
		}

		return $declarations;
	}//end withStatusTints()

	/**
	 * The status tint of one hue darkened until its badge text reads on it, or null to keep it.
	 *
	 * @param string $hue The status hue name, a key of {@see self::STATUS_HUES}.
	 * @param array<string, string> $declarations The repaired dark declarations.
	 *
	 * @return string|null The darkened hex tint, or null when ink or tint is not a plain hex colour or it already reads.
	 */
	private function darkenedStatusTint(string $hue, array $declarations): ?string {
		$ink = $this->hexRgb(value: ($declarations['--nldesign-color-text'] ?? null));
		$tint = $this->hexRgb(value: ($declarations['--nl-color-' . $hue . '-light'] ?? null));
		if ($ink === null || $tint === null) {
			return null;
		}

		$mixed = $this->blend(top: $this->contrast->parseColor(value: self::STATUS_HUES[$hue]), under: $ink, share: self::STATUS_HUE_SHARE);
		$ownText = $this->hexRgb(value: ($declarations['--nl-color-' . $hue . '-text'] ?? null));
		$texts = [$mixed];
		if ($ownText !== null) {
			$texts[] = $this->rgbToHex(rgb: $ownText);
		}

		return $this->darkenedTint(tint: $tint, texts: $texts);
	}//end darkenedStatusTint()

	/**
	 * The tint, darkened in lightness steps until every text reads on it, or
	 * null when it already reads (or cannot be made to).
	 *
	 * @param array{0:int,1:int,2:int} $tint The tint RGB.
	 * @param array<int, string> $texts The hex texts that must read on it.
	 *
	 * @return string|null The darkened hex tint, or null to keep the tint.
	 */
	private function darkenedTint(array $tint, array $texts): ?string {
		[$hue, $saturation, $lightness] = $this->rgbToHsl(rgb: $tint);
		$candidate = $tint;
		while ($this->worstRatio(background: $candidate, texts: $texts) < 4.5) {
			if ($lightness <= 0.0) {
				return null;
			}

			$lightness = max(0.0, ($lightness - self::STATUS_TINT_STEP));
			$candidate = $this->hslToRgb(hsl: [$hue, $saturation, $lightness]);
		}

		if ($candidate === $tint) {
			return null;
		}

		return $this->rgbToHex(rgb: $candidate);
	}//end darkenedTint()

	/**
	 * The lowest contrast of the texts on a background.
	 *
	 * @param array{0:int,1:int,2:int} $background The background RGB.
	 * @param array<int, string> $texts The hex texts.
	 *
	 * @return float The lowest ratio.
	 */
	private function worstRatio(array $background, array $texts): float {
		$worst = INF;
		foreach ($texts as $text) {
			$rgb = $this->contrast->parseColor(value: $text);
			if ($rgb !== null) {
				$worst = min($worst, $this->contrast->ratio(first: $rgb, second: $background));
			}
		}

		return $worst;
	}//end worstRatio()

	/**
	 * The RGB of a plain six-digit hex colour, or null for anything else.
	 *
	 * @param string|null $value The declared value.
	 *
	 * @return array{0:int,1:int,2:int}|null
	 */
	private function hexRgb(?string $value): ?array {
		if ($value === null || preg_match('/^#[0-9A-Fa-f]{6}$/', $value) !== 1) {
			return null;
		}

		return $this->contrast->parseColor(value: $value);
	}//end hexRgb()

	/**
	 * Give the error label a dark value that reads on the error fill (thematiq#1027).
	 *
	 * The stylesheet css/error-contrast.css paints the error chip and button label from
	 * {@see self::ERROR_LABEL}, white when it is absent. White suits the
	 * saturated light reds, but a dark variant derives a lighter red, and
	 * white on the usual #e72e2e is 4.35:1. The generic repair loop cannot
	 * help: it moves a label away from its fill and, when that fails, snaps
	 * to near-black #111111, which is 4.34:1 on the same red. Pure black
	 * reaches 4.83:1. So a missing or failing label becomes pure white or
	 * pure black, whichever reads better, white on a tie. A label the set
	 * authors in its own dark block is never rewritten.
	 *
	 * @param array<string, string> $declarations The dark declarations so far.
	 * @param string $designSystemId The design system the set wears (decides the fill token).
	 * @param array<int, string> $protectedTokens Tokens the set authored in its dark block.
	 *
	 * @return array<string, string> The declarations, with a readable error label where one was owed.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function withErrorLabel(array $declarations, string $designSystemId, array $protectedTokens): array {
		$fill = ($declarations[(self::ERROR_FILL_TOKENS[$designSystemId] ?? '')] ?? null);
		if ($fill === null || in_array(self::ERROR_LABEL, $protectedTokens, true) === true) {
			return $declarations;
		}

		$current = ($declarations[self::ERROR_LABEL] ?? null);
		if ($current !== null && ($this->contrast->measure(foreground: $current, background: $fill) ?? 0.0) >= 4.5) {
			return $declarations;
		}

		$declarations[self::ERROR_LABEL] = $this->labelInkOn(fill: $fill);

		return $declarations;
	}//end withErrorLabel()

	/**
	 * White or black, whichever reads better on a fill; white on a tie.
	 *
	 * @param string $fill The fill colour.
	 *
	 * @return string
	 */
	private function labelInkOn(string $fill): string {
		$white = ($this->contrast->measure(foreground: '#ffffff', background: $fill) ?? 0.0);
		$black = ($this->contrast->measure(foreground: '#000000', background: $fill) ?? 0.0);
		if ($black > $white) {
			return '#000000';
		}

		return '#ffffff';
	}//end labelInkOn()

	/**
	 * Build the dark-scoped logo url()'s path: the SAME relative form the light
	 * file `css/tokens/{set}.css` writes (`../../img/logos/...`), not one `..`
	 * deeper for the dark file's own directory.
	 *
	 * `--nldesign-logo-url` is an unregistered custom property, and a relative
	 * url() inside one is resolved where the var() is USED, against the
	 * stylesheet (or page) that substitutes it, not against the file that
	 * declares it. Light and dark are substituted in the same place, so they
	 * must spell the path the same way: with `../../../` the dark logo left the
	 * app and 404'd (`/apps/img/logos/<set>-dark.svg`) exactly where the light
	 * one resolved (`/apps/thematiq/img/logos/<set>.svg`); measured live on a
	 * PortalIQ site in dark mode, NC 34, and reproduced in Chromium with a
	 * consuming sheet at `css/systems/<bundle>/`. The absolute re-declaration in
	 * LogoLayerService::darkLayer() covers Nextcloud's own pages; the file has to
	 * be right on its own for a page that only links the set's stylesheets.
	 *
	 * @param string $logoDarkPath The app-relative `logo_dark` path (e.g. `img/logos/x-dark.svg`).
	 *
	 * @return string The path as it must appear inside `url(...)` in `css/tokens/dark/{set}.css`.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function relativeDarkLogoPath(string $logoDarkPath): string {
		return '../../' . $logoDarkPath;
	}//end relativeDarkLogoPath()

	/**
	 * Render the dual-scoped dark CSS file: a `@media (prefers-color-scheme:
	 * dark)` block excluding any explicit theme choice (auto theme + anonymous
	 * pages), and an unconditional `body[data-theme-dark], body[data-themes*=dark]`
	 * block for an explicit dark choice. Each block also applies on `:root`
	 * under the same condition (see {@see self::ROOT_SYSTEM_DARK}), so an alias
	 * declared on `:root`, such as the public bridge's roles, resolves dark. Exact selector shape verified against
	 * the NC 34 server checkout (design.md §1/§2).
	 *
	 * @param string $setId The token set id.
	 * @param array<string, string> $declarations The final (sorted) dark declarations.
	 * @param string $sourceHash The `sha256:...` hash of the source token file.
	 *
	 * @return string The rendered CSS.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function renderDarkCss(string $setId, array $declarations, string $sourceHash): string {
		$lines = [
			'/* GENERATED by nldesign DarkPaletteService v' . self::GENERATOR_VERSION
				. ' from tokens/' . $setId . '.css (' . $sourceHash . ') — do not edit */',
			...$this->systemDarkBlock(declarations: $declarations),
			...$this->chosenDarkBlock(declarations: $declarations),
		];

		return implode("\n", $lines) . "\n";
	}//end renderDarkCss()

	/**
	 * The `prefers-color-scheme: dark` block, for the auto theme and anonymous pages.
	 *
	 * @param array<string, string> $declarations The final dark declarations.
	 *
	 * @return array<int, string> The lines.
	 */
	private function systemDarkBlock(array $declarations): array {
		return [
			'@media (prefers-color-scheme: dark) {',
			'	body:not([data-theme-light]):not([data-theme-dark]):not([data-theme-light-highcontrast]):not([data-theme-dark-highcontrast]),',
			'	' . self::ROOT_SYSTEM_DARK . ' {',
			...$this->declarationLines(declarations: $declarations, indent: "\t\t"),
			'	}',
			'}',
		];
	}//end systemDarkBlock()

	/**
	 * The unconditional block for an explicit dark theme choice.
	 *
	 * @param array<string, string> $declarations The final dark declarations.
	 *
	 * @return array<int, string> The lines.
	 */
	private function chosenDarkBlock(array $declarations): array {
		return [
			'body[data-theme-dark],',
			'body[data-themes*=dark],',
			self::ROOT_CHOSEN_DARK . ' {',
			...$this->declarationLines(declarations: $declarations, indent: "\t"),
			'}',
		];
	}//end chosenDarkBlock()

	/**
	 * The CSS declaration lines of a dark block, one per token.
	 *
	 * @param array<string, string> $declarations The dark declarations.
	 * @param string $indent The indent of each line.
	 *
	 * @return array<int, string> The lines.
	 */
	private function declarationLines(array $declarations, string $indent): array {
		$lines = [];
		foreach ($declarations as $token => $value) {
			$lines[] = $indent . $token . ': ' . $value . ';';
		}

		return $lines;
	}//end declarationLines()

	/**
	 * Generate and write (or skip) the dark variant for one token set,
	 * handling freshness (source-hash comparison), directory creation, and
	 * write failures — all degrading to a logged warning, never an
	 * exception (theming is presentation, never allowed to fatal the app).
	 *
	 * @param string $setId The token set id.
	 * @param bool $force Regenerate even when the existing file is fresh.
	 *
	 * @return array{written: bool, skipped: bool, reason: string, warnings: array<int, array<string, mixed>>}
	 *                                                                                                         The outcome.
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - `$force` mirrors the standard CLI
	 * `--force` convention (also `occ thematiq:generate-dark-variants --force`); a
	 * skip-if-fresh/force-regenerate toggle on one write path, not two responsibilities.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function generateAndWrite(string $setId, bool $force = false): array {
		$reason = $this->skipReason(setId: $setId);
		if ($reason !== null) {
			return ['written' => false, 'skipped' => true, 'reason' => $reason, 'warnings' => []];
		}

		$tokenCss = $this->readTokenCss(setId: $setId);
		if ($tokenCss === null) {
			return ['written' => false, 'skipped' => true, 'reason' => 'source-missing', 'warnings' => []];
		}

		$sourceHash = $this->sourceHash(appPath: $this->appManager->getAppPath('thematiq'), setId: $setId, tokenCss: $tokenCss);
		if ($force === false && $this->isFresh(darkCss: $this->store->read(name: 'css/tokens/dark/' . $setId . '.css'), sourceHash: $sourceHash) === true) {
			return ['written' => false, 'skipped' => true, 'reason' => 'fresh', 'warnings' => []];
		}

		return $this->writeGenerated(setId: $setId);
	}//end generateAndWrite()

	/**
	 * Why a set's dark variant is not generated before its source is read: it is shipped and this
	 * service may not write shipped output, or its design system is not eligible.
	 *
	 * A shipped set's dark variant is build output, signed with the release. Rewriting it here is
	 * exactly the code integrity warning this guard exists to prevent; a stale one fails the build instead.
	 *
	 * @param string $setId The token set id.
	 *
	 * @return string|null `shipped` or `ineligible`, or null when generation may go ahead.
	 */
	private function skipReason(string $setId): ?string {
		$appPath = $this->appManager->getAppPath('thematiq');
		if ($this->isUploaded(setId: $setId) === false && $this->mayWriteShipped === false) {
			return 'shipped';
		}

		$meta = $this->loadSetMeta(appPath: $appPath, setId: $setId);
		if ($this->isEligible(designSystemId: $meta['design_system']) === false) {
			return 'ineligible';
		}

		return null;
	}//end skipReason()

	/**
	 * Generate a set's dark variant and store it.
	 *
	 * @param string $setId The token set id.
	 *
	 * @return array{written: bool, skipped: bool, reason: string, warnings: array<int, array<string, mixed>>}
	 *                                                                                                         The outcome.
	 */
	private function writeGenerated(string $setId): array {
		$generated = $this->generateForSet(setId: $setId);
		if ($generated === null) {
			return $this->outcome(written: false, reason: 'ineligible', warnings: []);
		}

		if ($this->storeDark(setId: $setId, css: $generated['css']) === false) {
			return $this->outcome(written: false, reason: 'not-writable', warnings: $generated['warnings']);
		}

		return $this->outcome(written: true, reason: '', warnings: $generated['warnings']);
	}//end writeGenerated()

	/**
	 * Store a set's generated dark CSS; a failure is logged and the set stays light-only.
	 *
	 * @param string $setId The token set id.
	 * @param string $css   The rendered dark CSS.
	 *
	 * @return bool True when the file was stored.
	 */
	private function storeDark(string $setId, string $css): bool {
		try {
			$this->store->write(name: 'css/tokens/dark/' . $setId . '.css', content: $css);
		} catch (\Throwable $e) {
			$this->logger->warning(
				'NL Design dark variant for "{set}" could not be stored; the set stays light-only.',
				['set' => $setId, 'exception' => $e]
			);
			return false;
		}

		return true;
	}//end storeDark()

	/**
	 * Build one set's write outcome; a set that was not written counts as skipped.
	 *
	 * @param bool                            $written  Whether the dark file was written.
	 * @param string                          $reason   Why it was not written, or an empty string.
	 * @param array<int, array<string, mixed>> $warnings The contrast-repair warnings.
	 *
	 * @return array{written: bool, skipped: bool, reason: string, warnings: array<int, array<string, mixed>>}
	 */
	private function outcome(bool $written, string $reason, array $warnings): array {
		return ['written' => $written, 'skipped' => ($written === false), 'reason' => $reason, 'warnings' => $warnings];
	}//end outcome()

	/**
	 * Generate (or skip) every discovered token set's dark variant.
	 *
	 * @param bool $force Regenerate even fresh files.
	 *
	 * The per-set outcome, keyed by set id.
	 *
	 * @return array<string, array{written: bool, skipped: bool, reason: string, warnings: array<int, array<string, mixed>>}>
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - see generateAndWrite()'s rationale; this
	 * simply fans the same `--force` convention out over every discovered set.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function generateAll(bool $force = false): array {
		$results = [];
		foreach ($this->discoverAllSetIds() as $setId) {
			$results[$setId] = $this->generateAndWrite(setId: $setId, force: $force);
		}

		return $results;
	}//end generateAll()

	/**
	 * Delete a custom set's dark variant file, if any (best-effort, never throws).
	 *
	 * @param string $setId The custom set id.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	public function deleteDarkVariant(string $setId): void {
		if ($this->isUploaded(setId: $setId) === false && $this->mayWriteShipped === false) {
			return;
		}

		$this->store->delete(name: 'css/tokens/dark/' . $setId . '.css');
		(new DarkPins(store: $this->store, parser: $this->parser))->delete(setId: $setId);
	}//end deleteDarkVariant()

	/**
	 * Whether an existing dark file was generated from the current source BY
	 * THE CURRENT GENERATOR.
	 *
	 * Both halves are required, and the second was missing: the version was
	 * stamped into every header and read by nothing, so {@see
	 * self::GENERATOR_VERSION} documented a way to force regeneration that did
	 * not exist. A generator fix then landed on an installation whose sources
	 * had not changed, every set reported "skipped (fresh)", and the artefacts
	 * still on disk were the ones the fix was written to replace — a silent
	 * no-op that reads exactly like a successful run.
	 *
	 * @param string|null $darkCss The existing dark stylesheet, or null when there is none.
	 * @param string $sourceHash The current `sha256:...` source hash.
	 *
	 * @return bool True when the file is fresh.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function isFresh(?string $darkCss, string $sourceHash): bool {
		if ($darkCss === null) {
			return false;
		}

		$header = substr($darkCss, 0, 512);
		if (str_contains($header, 'DarkPaletteService v' . self::GENERATOR_VERSION . ' ') === false) {
			return false;
		}

		return str_contains($header, $sourceHash);
	}//end isFresh()

	/**
	 * Convert an RGB triple to [hue, saturation, lightness] (hue in degrees
	 * 0-360, saturation/lightness in [0, 1]).
	 *
	 * @param array{0:int,1:int,2:int} $rgb The RGB triple (0-255 each).
	 *
	 * @return array{0: float, 1: float, 2: float} The [hue, saturation, lightness] triple.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function rgbToHsl(array $rgb): array {
		$r = ($rgb[0] / 255);
		$g = ($rgb[1] / 255);
		$b = ($rgb[2] / 255);

		$max = max($r, $g, $b);
		$min = min($r, $g, $b);
		$l = (($max + $min) / 2);

		if ($max === $min) {
			return [0.0, 0.0, $l];
		}

		$delta = ($max - $min);
		$h = $this->hueDegrees(channels: [$r, $g, $b], delta: $delta);

		return [$h, $this->hslSaturation(range: [$max, $min], lightness: $l), $l];
	}//end rgbToHsl()

	/**
	 * The HSL saturation of a colour that is not grey.
	 *
	 * @param array{0: float, 1: float} $range The largest and the smallest channel (they differ).
	 * @param float $lightness The HSL lightness.
	 *
	 * @return float The saturation in [0, 1].
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function hslSaturation(array $range, float $lightness): float {
		[$max, $min] = $range;
		$delta = ($max - $min);
		if ($lightness > 0.5) {
			return ($delta / (2 - $max - $min));
		}

		return ($delta / ($max + $min));
	}//end hslSaturation()

	/**
	 * The hue in degrees [0, 360) of a colour that is not grey.
	 *
	 * @param array{0: float, 1: float, 2: float} $channels The red, green and blue channels, normalised to [0, 1].
	 * @param float $delta The spread between the largest and the smallest channel (non-zero).
	 *
	 * @return float The hue in degrees.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function hueDegrees(array $channels, float $delta): float {
		// Use fmod(), not `%` — the hue is a float, and PHP's `%` silently
		// truncates both operands to int, which would corrupt sub-degree hue
		// precision (and break the "hue preserved" contract).
		$h = fmod($this->hueSector(channels: $channels, delta: $delta) * 60, 360);
		if ($h < 0) {
			$h += 360;
		}

		return $h;
	}//end hueDegrees()

	/**
	 * Compute the pre-normalisation hue sector value (before the `* 60` scale
	 * and `fmod(…, 360)` wrap) for the standard RGB->HSL conversion. Early
	 * returns instead of an if/else-if/else chain, one sector per channel
	 * being the maximum.
	 *
	 * @param array{0: float, 1: float, 2: float} $channels The red, green and blue channels, normalised to [0, 1].
	 * @param float $delta The spread between the largest and the smallest channel (non-zero).
	 *
	 * @return float The pre-normalisation hue sector value.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function hueSector(array $channels, float $delta): float {
		$r = (float)$channels[0];
		$g = (float)$channels[1];
		$b = (float)$channels[2];
		$max = max($r, $g, $b);
		if ($max === $g) {
			return ((($b - $r) / $delta) + 2);
		}

		if ($max === $b) {
			return ((($r - $g) / $delta) + 4);
		}

		// $max === $r: the sector wraps by 6 when green is below blue.
		return ((($g - $b) / $delta) + (6 * (int)($g < $b)));
	}//end hueSector()

	/**
	 * Convert [hue, saturation, lightness] to an RGB triple.
	 *
	 * @param array{0: float, 1: float, 2: float} $hsl Hue in degrees [0, 360), saturation in [0, 1] and
	 *     lightness in [0, 1].
	 *
	 * @return array{0:int,1:int,2:int} The RGB triple (0-255 each).
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function hslToRgb(array $hsl): array {
		[$hue, $saturation, $lightness] = $hsl;
		$saturation = $this->clamp(value: $saturation, min: 0.0, max: 1.0);
		$lightness = $this->clamp(value: $lightness, min: 0.0, max: 1.0);

		if ($saturation === 0.0) {
			$v = $this->toByte(unit: $lightness);

			return [$v, $v, $v];
		}

		$pq = $this->hslIntermediates(saturation: $saturation, lightness: $lightness);

		// Use fmod(), not `%` — see the rgbToHsl() note above; the second fmod wraps a negative hue.
		$hNorm = (fmod((fmod($hue, 360) + 360), 360) / 360);

		return array_map(
			fn (float $t): int => $this->toByte(unit: $this->hueToRgbChannel(pq: $pq, t: $t)),
			[($hNorm + (1 / 3)), $hNorm, ($hNorm - (1 / 3))]
		);
	}//end hslToRgb()

	/**
	 * The P and Q intermediates of the HSL->RGB conversion.
	 *
	 * @param float $saturation Saturation in [0, 1].
	 * @param float $lightness Lightness in [0, 1].
	 *
	 * @return array{0: float, 1: float} P and Q.
	 *
	 * @spec openspec/specs/dark-mode/spec.md
	 */
	private function hslIntermediates(float $saturation, float $lightness): array {
		$q = (($lightness + $saturation) - ($lightness * $saturation));
		if ($lightness < 0.5) {
			$q = ($lightness * (1 + $saturation));
		}

		return [((2 * $lightness) - $q), $q];
	}//end hslIntermediates()

	/**
	 * One channel of the standard HSL->RGB conversion.
	 *
	 * @param array{0: float, 1: float} $pq The P and Q intermediates.
	 * @param float $t The hue-shifted normalised position.
	 *
	 * @return float The channel value in [0, 1].
	 */
	private function hueToRgbChannel(array $pq, float $t): float {
		[$p, $q] = $pq;
		$t = $this->wrapHue(t: $t);

		if ($t < (1 / 6)) {
			return ($p + (($q - $p) * 6 * $t));
		}

		if ($t < 0.5) {
			return $q;
		}

		if ($t < (2 / 3)) {
			return ($p + (($q - $p) * ((2 / 3) - $t) * 6));
		}

		return $p;
	}//end hueToRgbChannel()

	/**
	 * A normalised hue offset wrapped back into 0..1.
	 *
	 * @param float $t The offset, at most one turn outside 0..1.
	 *
	 * @return float The wrapped offset.
	 */
	private function wrapHue(float $t): float {
		if ($t < 0) {
			$t += 1;
		}

		if ($t > 1) {
			$t -= 1;
		}

		return $t;
	}//end wrapHue()

	/**
	 * Convert an RGB triple to a lowercase `#rrggbb` hex string.
	 *
	 * @param array{0:int,1:int,2:int} $rgb The RGB triple.
	 *
	 * @return string The hex colour string.
	 */
	private function rgbToHex(array $rgb): string {
		return sprintf(
			'#%02x%02x%02x',
			$this->clampInt(value: $rgb[0]),
			$this->clampInt(value: $rgb[1]),
			$this->clampInt(value: $rgb[2])
		);
	}//end rgbToHex()

	/**
	 * The fourth hex pair for an alpha below 1, or '' for an opaque colour.
	 *
	 * @param float $alpha The alpha, 0-1.
	 *
	 * @return string Two lowercase hex digits, or an empty string.
	 *
	 * @spec openspec/specs/dark-mode/spec.md#requirement-derived-dark-values-keep-the-light-values-alpha
	 */
	private function alphaSuffix(float $alpha): string {
		if ($alpha >= 1.0) {
			return '';
		}

		return sprintf('%02x', $this->clampInt(value: $this->toByte(unit: $alpha)));
	}//end alphaSuffix()

	/**
	 * Clamp a float into [min, max].
	 *
	 * @param float $value The value.
	 * @param float $min The minimum.
	 * @param float $max The maximum.
	 *
	 * @return float The clamped value.
	 */
	private function clamp(float $value, float $min, float $max): float {
		return max($min, min($max, $value));
	}//end clamp()

	/**
	 * Scale a [0, 1] value to a 0-255 channel, halves rounded up.
	 *
	 * The product is first rounded to 15 significant digits, so float noise such as
	 * 101.49999999999999 gives the same channel on every PHP version: PHP 8.3's round()
	 * did this pre-rounding itself, PHP 8.4's round() does not.
	 *
	 * @param float $unit The value, normalised to [0, 1].
	 *
	 * @return int The channel value.
	 */
	private function toByte(float $unit): int {
		$value = ($unit * 255);
		if (abs($value) < 1.0E-9) {
			return 0;
		}

		$scale = (10 ** (14 - (int)floor(log10(abs($value)))));
		return (int)round(round($value * $scale) / $scale);
	}//end toByte()

	/**
	 * Clamp an int channel into [0, 255].
	 *
	 * @param int $value The channel value.
	 *
	 * @return int The clamped value.
	 */
	private function clampInt(int $value): int {
		return max(0, min(255, $value));
	}//end clampInt()
}//end class
