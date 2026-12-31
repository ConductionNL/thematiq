<?php
/**
 * @var array $tokenSets
 * @var string $currentTokenSet
 * @var string $currentDesignSystem
 * @var bool $darkVariantsEnabled
 * @var bool $marianneEnabled
 * @var array{state: string, configReadOnly: bool, foreignClass: ?string} $emailThemingState
 * @var array{orgName: string, accessibilityUrl: string, privacyUrl: string} $emailFooterConfig
 * @var string $occEnableCommand
 * @var string $occDisableCommand
 * @var array{tokenSet: string, name: string}|null $activePreview
 * @var string[] $activeIconPacks
 * @var 'design-system'|'override' $iconPackSource
 * @var bool $mockUi
 * @var string $environment
 * @var string $environmentCommand
 */

// The page's first reads are answered from its render (bootReads); before every script that reads.
script('thematiq', 'lib/bootReads');
// Load the pure token/colour transforms first so admin.js can consume them via
// window.NldesignTokenTransforms (admin.js falls back to inline copies if absent).
script('thematiq', 'lib/tokenTransforms');
// Loaders of blocks inside a closed panel wait until it opens (window.ThematiqWhenShown).
script('thematiq', 'lib/whenShown');
// The stylesheet layer swap (window.NldesignLayerSwap): applies a token set to
// the page the admin is on by replacing Thematiq's <link>/<style> elements with
// the ones the server would emit for the new set — no reload. admin.js falls
// back to its old reload-asking toasts when the module is absent.
script('thematiq', 'lib/layerSwap');
// The audit log's value formatting (window.ThematiqAuditFormat): four pure
// functions the panel renders each entry with. A module of its own so they can
// be unit-tested; admin.js falls back to raw values when it is absent.
script('thematiq', 'lib/auditFormat');
// The error state of a form field, its reason under it (window.ThematiqFieldError).
script('thematiq', 'lib/fieldError');
// The simple brand form (window.NldesignBrandForm, on window.NldesignTokenConverter): the preview
// derives the set from two colours exactly as BrandFormService stores it.
script('thematiq', 'lib/tokenConverter');
script('thematiq', 'lib/brandForm');
// The upload result of the own sets panel (window.ThematiqUploadResult), read by admin.js.
script('thematiq', 'lib/uploadResult');
// The per-app theming list's search, count and exclusion list
// (window.NldesignAppTheming); admin.js builds the dropdown from it.
script('thematiq', 'lib/appTheming');
// What syncing Nextcloud's own theming to a set would do
// (window.NldesignThemingPlan); admin.js shows and applies the plan.
script('thematiq', 'lib/themingPlan');
// The inert markup renderer (window.NldesignMarkupRender) admin.js and the
// playground put their built markup through instead of assigning innerHTML.
script('thematiq', 'lib/markupRender');
// Sort and filter from the column headers of every table[data-column-controls].
script('thematiq', 'lib/tableColumnControls');
// The board-drawn icon inside every button that names one (data-thematiq-icon).
script('thematiq', 'lib/buttonIcons');
// The board-drawn dialog frame and the dialogs admin.js opens in it.
script('thematiq', 'dialogs/admin-dialog');
script('thematiq', 'dialogs/reset-theme-dialog');
script('thematiq', 'dialogs/new-theme-dialog');
script('thematiq', 'dialogs/save-overrides-dialog');
script('thematiq', 'dialogs/base-tokens-dialog');
script('thematiq', 'dialogs/theming-update-dialog');
script('thematiq', 'dialogs/bundle-preview-dialog');
style('thematiq', 'admin-dialog');
script('thematiq', 'admin');
script('thematiq', 'admin-assistant-mark');
script('thematiq', 'admin-header-search');
script('thematiq', 'admin-active-set-preview');
script('thematiq', 'admin-token-sets-table');
script('thematiq', 'admin-website-lettering');
script('thematiq', 'admin-panels');
// The tabs of the page, the open one in the URL fragment (after the panels, which share the fragment).
script('thematiq', 'admin-tabs');
script('thematiq', 'admin-layout-panel');
script('thematiq', 'admin-dark-panel');
script('thematiq', 'admin-token-set-panel');
script('thematiq', 'admin-components-panel');
script('thematiq', 'admin-motion-panel');
script('thematiq', 'admin-custom-css-panel');
script('thematiq', 'admin-log-panel');
script('thematiq', 'admin-fonts-panel');
script('thematiq', 'admin-contrast-panel');
script('thematiq', 'admin-bundle-panel');
script('thematiq', 'admin-assistant-panel');
script('thematiq', 'admin-switches-panel');
script('thematiq', 'admin-gallery-panel');
script('thematiq', 'admin-own-sets-panel');
script('thematiq', 'admin-groups-panel');
script('thematiq', 'admin-brands-panel');
script('thematiq', 'admin-email-panel');
script('thematiq', 'admin-own-tokens-panel');
script('thematiq', 'admin-environment-panel');
style('thematiq', 'environment-marker');
style('thematiq', 'admin-panels');
script('thematiq', 'admin-config-source');
script('thematiq', 'admin-version-card');
script('thematiq', 'admin-documents');
script('thematiq', 'admin-app-brands');
script('thematiq', 'admin-set-licence');
script('thematiq', 'admin-workspace-icons');
style('thematiq', 'admin');
// Your own tokens and the deprecations list (authoring-token-lifecycle).
script('thematiq', 'ownTokens');
// The component playground: the selector / stage / tokens instrument that
// admin.js's token editor is rebuilt into. Loaded AFTER admin.js because it
// attaches to the editor that script renders, and waits for it.
// The sanitiser and the sandboxed frame of the playground's "Your component" stage.
script('thematiq', 'lib/markupSanitizer');
script('thematiq', 'lib/ownComponentFrame');
// The code editor of that stage, bundled by `npm run build:code-editor`. A
// checkout that has not run the build has no such file, and the stage then keeps
// its plain text areas; asking for a missing script would fail the page.
if (file_exists(__DIR__ . '/../../js/vendor/codeEditor.js') === true) {
	script('thematiq', 'vendor/codeEditor');
}
script('thematiq', 'admin-core-theming-cards');
script('thematiq', 'admin-typography-cards');
style('thematiq', 'admin-typography-cards');
style('thematiq', 'admin-core-theming-cards');
script('thematiq', 'playground');
style('thematiq', 'playground');
// Nextcloud's own login-page stylesheet, scoped to the playground's login card.
// It is the one part of Nextcloud whose CSS this page does not already load —
// the component chunks for buttons, inputs and checkboxes it does — which is
// why only the login card needed a copy of its own. Generated from a vendored
// upstream file; see scripts/generate-guest-css.mjs.
style('thematiq', 'playground-guest');
if ($_['mockUi'] === true) {
	// Presentation mock — only with `?mock=1` (lib/Settings/Admin.php).
	script('thematiq', 'admin-mock');
	style('thematiq', 'admin-mock');
}
?>

<!-- Server state for js/admin.js (tokenSets, currentTokenSet, activePreview,
     iconPackSource) travels via IInitialState, provided in
     lib/Settings/Admin.php and read with OCP.InitialState.loadState() — NOT
     via data-* attributes on this element. See ADR-004. -->
<div id="nldesign-settings" class="section">
	<!-- The tabs of the page (js/admin-tabs.js, strip in page-header.php): each tab is the
	     URL fragment (#general, #nextcloud, #sets, #layout, #typography, #tokens, #groups, #log).
	     The panels below belong to the tab whose row lists them (page-header.php). -->
	<div class="thematiq-tab" id="thematiq-tab-general" data-thematiq-tab="general" role="tabpanel" aria-labelledby="thematiq-tab-button-general">
	<!-- General's row under the head, as TqTheming draws it: what the page does, then Preview. -->
	<div class="thematiq-general-row">
		<p class="thematiq-general-row__lead">
			<?php
			// One literal, so the translation tools find the sentence whole.
			// phpcs:ignore Generic.Files.LineLength.MaxExceeded
			p($l->t('Nextcloud sets the name, the colour and the logo. On top of that, thematiq lays your organisation\'s house style over the whole workplace: tokens, layout, website and the dark variant.'));
			?>
		</p>
		<div class="thematiq-tab-actions" id="thematiq-general-actions">
			<button type="button" id="nldesign-preview-btn" class="thematiq-page-header__action">
				<span class="thematiq-page-header__icon thematiq-page-header__icon--preview" aria-hidden="true"></span>
				<?php p($l->t('Preview in my session')); ?>
			</button>
		</div>
	</div>
	<!-- The version card TqTheming draws (first-time-setup REQ-TQFS-012): filled and wired by
	     js/admin-version-card.js from GET /api/setup/status. -->
	<section class="thematiq-card thematiq-version-card" id="thematiq-version-card" aria-labelledby="thematiq-version-card-title">
		<div class="thematiq-version-card__head">
			<div class="thematiq-version-card__titles">
				<h2 id="thematiq-version-card-title" class="thematiq-card__title"><?php p($l->t('Version information')); ?></h2>
				<span class="thematiq-card__lead"><?php p($l->t('About this installation of Thematiq.')); ?></span>
			</div>
			<!-- The OTAP environment this server declares in config.php, read-only
			     (openspec/specs/environment-marker/spec.md). -->
			<div class="nldesign-environment" id="nldesign-environment">
				<?php // phpcs:disable Squiz.NamingConventions.ValidVariableName.NotCamelCaps -- a template reads its parameters from $_. ?>
				<?php if ($_['environment'] !== ''): ?>
					<span class="nldesign-environment__chip"><?php
						p(str_replace('{environment}', (string)($_['environment']), $l->t('Environment: {environment}')));
					?></span>
				<?php else: ?>
					<p class="settings-hint"><?php p($l->t('No environment is set, so no page is marked. Declare it in config.php with:')); ?></p>
					<code class="thematiq-code-block"><?php p($_['environmentCommand']); ?></code>
				<?php endif; ?>
				<?php // phpcs:enable Squiz.NamingConventions.ValidVariableName.NotCamelCaps ?>
			</div>
		</div>
		<dl class="thematiq-version-card__rows">
			<dt><?php p($l->t('Version')); ?></dt>
			<dd class="thematiq-version-card__version">-</dd>
			<dt><?php p($l->t('Configured version')); ?></dt>
			<dd class="thematiq-version-card__configured">-</dd>
			<dt><?php p($l->t('Nextcloud')); ?></dt>
			<dd class="thematiq-version-card__nextcloud">-</dd>
			<dt><?php p($l->t('First-time setup')); ?></dt>
			<dd>
				<span class="thematiq-version-card__state">-</span>
				<span class="thematiq-version-card__detail settings-hint"></span>
			</dd>
			<dt><?php p($l->t('Support')); ?></dt>
			<dd class="thematiq-version-card__support">
				<a href="mailto:support@conduction.nl">support@conduction.nl</a><?php p($l->t(', for an SLA')); ?>
				<a href="mailto:sales@conduction.nl">sales@conduction.nl</a>
			</dd>
		</dl>
		<div class="thematiq-version-card__actions">
			<button type="button" class="button thematiq-version-card__setup"><?php p($l->t('Set up again')); ?></button>
			<button type="button" class="button thematiq-version-card__walkthrough">
				<?php p($l->t('Apps menu walkthrough')); ?>
			</button>
			<a class="button thematiq-version-card__help" target="_blank" rel="noopener noreferrer"
			   href="https://github.com/ConductionNL/thematiq/issues/new?template=feature-request.yml&amp;title=%5BFEATURE%5D+">
				<?php p($l->t('Help us: suggest an idea')); ?>
			</a>
		</div>
		<p class="settings-hint thematiq-version-card__walkthrough-note" id="thematiq-version-card-walkthrough-note" hidden>
			<?php p($l->t('Not available: the Thematiq apps menu shows only with the workplace top bar. On the Layout tab, choose "Workplace layout: Light top bar" and "Top bar style: Workplace, with your name and role".')); ?>
		</p>
		<p class="settings-hint thematiq-version-card__locked" hidden>
			<?php p($l->t('The house style of this environment comes from the deployment configuration, so it is set up there.')); ?>
		</p>
	</section>

	<!-- The Active token set card TqTheming draws: the picker with its chips, then
	     what can be done with the set. -->
	<section class="nldesign-token-set-selector thematiq-card"
		aria-labelledby="thematiq-active-set-title">
		<h2 id="thematiq-active-set-title" class="thematiq-card__title"><?php p($l->t('Active token set')); ?></h2>
		<label for="nldesign-token-set-select"><?php p($l->t('Token set')); ?></label>
		<!-- Search the list by name (openspec/changes/token-set-picker-search). admin.js
		     hides the sets that do not match; the selected set always stays in the list. -->
		<div class="nldesign-token-set-search">
			<input type="search" id="nldesign-token-set-search" class="nldesign-token-set-search__input"
				   aria-label="<?php p($l->t('Search the design token sets')); ?>"
				   aria-controls="nldesign-token-set-select"
				   placeholder="<?php p($l->t('Search by name')); ?>"
				   autocomplete="off">
			<span id="nldesign-token-set-search-status" class="nldesign-token-set-search__status" role="status" aria-live="polite"></span>
		</div>
		<div class="nldesign-token-set-row">
			<select id="nldesign-token-set-select" name="nldesign-token-set">
				<?php foreach ($_['tokenSets'] as $tokenSet): ?>
					<option value="<?php p($tokenSet['id']); ?>"
							data-design-system="<?php p($tokenSet['design_system'] ?? 'nldesign'); ?>"
							<?php if ($_['currentTokenSet'] === $tokenSet['id']): ?>selected<?php endif; ?>>
						<?php p($tokenSet['name']); ?>
					</option>
				<?php endforeach; ?>
			</select>
			<span id="nldesign-design-system-badge" class="nldesign-badge"></span>
			<!-- Vocabulary-completeness badge (openspec/specs/token-sets/spec.md's
			     "Incomplete sets are surfaced in the admin dropdown"). Empty and
			     hidden until admin.js reads the selected set's `warnings` — the same
			     channel the WCAG contrast warning already travels on — so a set that
			     never declares the tokens the design system reads is not silently
			     presented as its own brand. -->
			<span id="nldesign-token-set-completeness-badge" class="nldesign-badge" hidden></span>
		</div>
		<!-- A running planned switch puts its token set back on every job run, so a
		     set picked here would silently not last. admin.js fills and shows this
		     while one runs (openspec/specs/scheduled-switch/spec.md). -->
		<!-- Nextcloud's own theme follows every change of set (openspec/specs/first-time-setup,
		     REQ-TQFS-013); js/admin.js saves it at once. Locked with the rest under a configuration source. -->
		<label class="thematiq-core-follows" for="thematiq-core-theming-follows">
			<!-- TqTheming draws this as one bordered row: the title and its hint on the left, the switch on
			     the right. The whole row is the switch's label; the title alone names it. -->
			<strong class="thematiq-core-follows__title" id="thematiq-core-theming-follows-title">
				<?php p($l->t('Keep the Nextcloud theme in line with the set')); ?>
			</strong>
			<span class="settings-hint" id="thematiq-core-theming-follows-hint">
				<?php p($l->t(
					'Nextcloud\'s logo, colours and favicon follow the set, also on the next change. Off: thematiq leaves the Nextcloud theme alone.'
				)); ?>
			</span>
			<span class="settings-hint" id="thematiq-core-theming-follows-status" role="status" aria-live="polite"></span>
			<!-- Checked by js/admin.js from the coreThemingFollows initial state. -->
			<input type="checkbox" class="thematiq-core-follows__switch" role="switch" id="thematiq-core-theming-follows"
				   aria-labelledby="thematiq-core-theming-follows-title"
				   aria-describedby="thematiq-core-theming-follows-hint">
		</label>
		<!-- The preview tabs, swatches and samples; js/admin-active-set-preview.js draws them. -->
		<div class="thematiq-active-set-preview" id="thematiq-active-set-preview"></div>
		<p class="settings-hint" id="nldesign-token-set-switch-note" role="status" hidden></p>
		<!-- The selected set is another organisation's house style and nobody
		     confirmed it yet (openspec/changes/archive/2026-11-22-token-set-licence-gate/specs/token-set-licences/spec.md).
		     Filled by js/admin-set-licence.js. -->
		<p class="settings-hint nldesign-set-licence-hint" id="nldesign-set-licence-hint" role="status" hidden></p>
		<!-- What can be done with the selected set: the buttons act on it, the
		     links read it. A row of their own, so they no longer wrap into the
		     select's line at arbitrary points. -->
		<div class="nldesign-token-set-actions">
			<button type="button" id="nldesign-reset-theme-btn" class="button">
				<?php p($l->t('Back to the Nextcloud theme')); ?>
			</button>
			<!-- The file format of the download, for Figma and other design tools
			     (openspec/changes/figma-token-files). The rows under Custom token sets use it too. -->
			<select id="nldesign-figma-format" class="nldesign-figma-format"
					aria-label="<?php p($l->t('File format of the design tokens download')); ?>">
				<option value="dtcg"><?php p($l->t('W3C design tokens')); ?></option>
				<option value="figma"><?php p($l->t('Figma variables')); ?></option>
				<option value="tokens-studio"><?php p($l->t('Tokens Studio for Figma')); ?></option>
				<option value="tokens-studio-legacy"><?php p($l->t('Tokens Studio for Figma, older spelling')); ?></option>
				<option value="openproject"><?php p($l->t('OpenProject plugin set file')); ?></option>
			</select>
			<button type="button" id="nldesign-dtcg-download" data-thematiq-icon="download" class="button">
				<?php p($l->t('Download as design tokens')); ?>
			</button>
			<!-- Token reference of the selected set (openspec/specs/token-reference/spec.md);
			     admin.js keeps both links on the selected set. -->
			<span class="nldesign-token-set-links">
				<a id="nldesign-token-reference-link" class="nldesign-token-reference-link" data-thematiq-icon="open-in-new"
					target="_blank" rel="noopener noreferrer"><?php p($l->t('Open token set')); ?><span class="hidden-visually"> <?php p($l->t('(opens in a new tab)')); ?></span></a>
				<a id="nldesign-token-reference-download" class="nldesign-token-reference-link" data-thematiq-icon="download"><?php p($l->t('Download token overview')); ?></a>
			</span>
		</div>
		<p class="thematiq-card__note">
			<?php
			// One literal, so the translation tools find the sentence whole.
			// phpcs:ignore Generic.Files.LineLength.MaxExceeded
			p($l->t('File formats: W3C design tokens, Figma with every colour as text, Tokens Studio for Figma, Tokens Studio in the old spelling with value and type, and the set file for the OpenProject plugin. A token keeps the same path in every format. The set file moves a set to the plugin without a connection. Any file can be uploaded again as a custom token set.'));
			?>
		</p>
	</section>

	<!-- Token sets as TqTheming draws them; js/admin-token-sets-table.js fills the
	     table from the tokenSets state and sends Use this token set through the
	     picker above. -->
	<section class="thematiq-token-sets" id="thematiq-token-sets" aria-labelledby="thematiq-token-sets-title">
		<div class="thematiq-token-sets__head">
			<div class="thematiq-token-sets__intro">
				<h2 id="thematiq-token-sets-title" class="thematiq-card__title"><?php p($l->t('Token sets')); ?></h2>
				<span class="thematiq-token-sets__count"></span>
			</div>
			<div class="thematiq-token-sets__tools">
				<label for="thematiq-token-sets-search" class="hidden-visually"><?php p($l->t('Search token sets')); ?></label>
				<span class="thematiq-token-sets__field">
					<span class="thematiq-token-sets__icon thematiq-token-sets__icon--search" aria-hidden="true"></span>
					<input type="search" id="thematiq-token-sets-search" class="thematiq-token-sets__search"
						placeholder="<?php p($l->t('Search token sets')); ?>" autocomplete="off">
				</span>
				<button type="button" class="thematiq-token-sets__own" data-thematiq-icon="plus"><?php p($l->t('Own token set')); ?></button>
			</div>
		</div>
		<div class="thematiq-card thematiq-token-sets__card">
			<div class="thematiq-token-sets__scroll">
				<table class="thematiq-token-sets__table">
					<thead>
						<tr>
						<th scope="col" data-column="name"><button type="button"><?php p($l->t('Name')); ?></button></th>
						<th scope="col" data-column="designSystem"><button type="button"><?php p($l->t('Design system')); ?></button></th>
						<th scope="col" data-column="primary"><button type="button"><?php p($l->t('Primary colour')); ?></button></th>
						<th scope="col" data-column="layout"><button type="button"><?php p($l->t('Layout')); ?></button></th>
						<th scope="col" data-column="status"><button type="button"><?php p($l->t('Status')); ?></button></th>
							<th scope="col"><span class="hidden-visually"><?php p($l->t('Actions')); ?></span></th>
						</tr>
					</thead>
					<tbody></tbody>
				</table>
			</div>
			<div class="thematiq-token-sets__footer">
				<span class="thematiq-token-sets__shown" aria-live="polite"></span>
				<button type="button" class="thematiq-token-sets__more"><?php p($l->t('Show more')); ?></button>
			</div>
		</div>
	</section>

	<!-- House styles whose licence limits their use to their owner: the warning,
	     the licence text and the confirmation per set
	     (openspec/changes/archive/2026-11-22-token-set-licence-gate/specs/token-set-licences/spec.md). Filled by js/admin-set-licence.js. -->
	<!-- A card with a search over a list of its own height: six rows at least, fewer only when the search leaves fewer (#2512). -->
	<section class="thematiq-card nldesign-set-licences" id="nldesign-set-licences" aria-labelledby="nldesign-set-licences-title" hidden>
		<h2 id="nldesign-set-licences-title" class="thematiq-card__title"><?php p($l->t('House styles of other organisations')); ?></h2>
		<div class="nldesign-set-licences-awaiting" id="nldesign-set-licences-awaiting" role="alert" hidden></div>
		<p class="settings-hint"><?php p($l->t('These house styles belong to the organisation they are named after. You can apply one after you confirm that you may use it.')); ?></p>
		<label for="nldesign-set-licences-search" class="hidden-visually"><?php p($l->t('Search house styles')); ?></label>
		<span class="thematiq-token-sets__field nldesign-set-licences-field">
			<span class="thematiq-token-sets__icon thematiq-token-sets__icon--search" aria-hidden="true"></span>
			<input type="search" id="nldesign-set-licences-search" class="thematiq-token-sets__search nldesign-set-licences-search"
				placeholder="<?php p($l->t('Search house styles')); ?>" autocomplete="off"
				aria-controls="nldesign-set-licences-list" aria-describedby="nldesign-set-licences-count">
		</span>
		<div class="nldesign-set-licences-scroll" id="nldesign-set-licences-scroll" tabindex="0" role="region" aria-labelledby="nldesign-set-licences-title nldesign-set-licences-count">
			<div id="nldesign-set-licences-list" data-compdiff-exempt="sample-list"></div>
		</div>
		<p class="nldesign-set-licences-empty" id="nldesign-set-licences-empty" hidden><?php p($l->t('No house style matches your search.')); ?></p>
		<!-- Made live by js/admin-set-licence.js after its first fill. -->
		<p class="nldesign-set-licences-count" id="nldesign-set-licences-count"></p>
	</section>

	<!-- Active icon pack — read-only indicator (theme-switchable iconography,
	     openspec/specs/icon-packs/spec.md). Reflects the currently PERSISTED
	     token set (not an unpublished dropdown selection); no write control
	     for the appconfig `icon_pack` override in this change. -->
	<div class="nldesign-icon-pack-indicator" id="nldesign-icon-pack-indicator">
		<h3><?php p($l->t('Active icon pack')); ?></h3>
		<p class="nldesign-icon-pack-value" id="nldesign-icon-pack-value">
			<?php if (empty($_['activeIconPacks'])): ?>
				<?php p($l->t('Nextcloud stock icons (no custom pack)')); ?>
			<?php else: ?>
				<?php p(implode(', ', $_['activeIconPacks'])); ?>
			<?php endif; ?>
		</p>
		<p class="settings-hint" id="nldesign-icon-pack-source">
			<?php if ($_['iconPackSource'] === 'override'): ?>
				<?php p($l->t('Source: set by an administrator with occ config:app:set thematiq icon_pack')); ?>
			<?php else: ?>
				<?php p($l->t('Source: the active design system')); ?>
			<?php endif; ?>
		</p>
		<p class="settings-hint">
			<?php
			// One literal, so the translation tools find the sentence whole.
			// phpcs:ignore Generic.Files.LineLength.MaxExceeded
			p($l->t('The icon pack is the set of icons that comes with the house style, such as the icons of the Dutch or the French government. Thematiq and the apps that ask it for an icon use this pack. Nextcloud\'s own icons stay as they are, apart from what the house style restyles.'));
			?>
		</p>
	</div>

	<!-- Marianne (French State typeface) — restricted, gated, off by default.
	     Only meaningful for the lasuite design system: server-rendered
	     hidden otherwise for the initial paint, and toggled live by
	     admin.js on token-set selection (same data-design-system option
	     attribute updateDesignSystemBadge() already reads). Notice text is
	     unmissable at this point-of-selection per
	     openspec/specs/marianne-font/spec.md. -->
	<div class="nldesign-marianne-gate" id="nldesign-marianne-gate"
		 style="<?php echo ($_['currentDesignSystem'] !== 'lasuite') ? 'display:none' : ''; ?>">
		<p class="nldesign-license-notice" id="nldesign-marianne-notice">
			<?php p($l->t('Marianne is the official typeface of the French State and is reserved for French State administrations. Enable it only if your organisation is a French State agency. Otherwise Inter is used.')); ?>
		</p>
		<div class="nldesign-option">
			<input type="checkbox"
				   name="nldesign-marianne-enabled"
				   id="nldesign-marianne-enabled"
				   class="checkbox"
				   <?php if ($_['marianneEnabled']): ?>checked<?php endif; ?>>
			<label for="nldesign-marianne-enabled">
				<?php p($l->t('Our organisation is a French State agency (administration de l\'État)')); ?>
			</label>
		</div>
	</div>

	<!-- Active theme preview ("proefdraaien") — only rendered for the
	     requesting admin's own active preview; publishing runs the existing
	     apply + theming-sync dialogs before calling the publish endpoint. -->
	<div class="nldesign-active-preview" id="nldesign-active-preview"
		 style="<?php echo ($_['activePreview'] === null) ? 'display:none' : ''; ?>">
		<p class="settings-hint" role="status">
			<?php // phpcs:ignore Squiz.NamingConventions.ValidVariableName.NotCamelCaps -- a template reads its parameters from $_.
			p(str_replace('{name}', (string)(($_['activePreview']['name'] ?? '')), $l->t('Previewing "{name}" in your session only.'))); ?>
		</p>
		<button type="button" id="nldesign-preview-publish-btn" class="button">
			<?php p($l->t('Publish')); ?>
		</button>
		<button type="button" id="nldesign-preview-discard-btn" class="button">
			<?php p($l->t('Discard')); ?>
		</button>
	</div>
	</div>

	<!-- Name, colour and logo (#nextcloud), as TqAdminNameColourLogo draws it: thematiq's cards over
	     Nextcloud's own theming values, above Nextcloud's own form. js/admin-tabs.js moves this block in
	     front of that form and shows both with the tab; js/admin-core-theming-cards.js saves the cards
	     through Nextcloud's own theming endpoints. -->
	<?php
	// phpcs:disable Squiz.NamingConventions.ValidVariableName.NotCamelCaps -- a template reads its parameters from $_.
	$core = $_['coreTheming'];
	$follows = $_['coreFollows'] === true;
	$primaryFact = $core['primary_color'] !== '' ? strtoupper($core['primary_color']) : $l->t('Nextcloud\'s default');
	if ($follows === true && $core['primary_color'] !== '') {
		$primaryFact = str_replace('{colour}', strtoupper($core['primary_color']), $l->t('{colour}, from the token set'));
	}
	$plainBackground = ($core['backgroundMime'] === 'backgroundColor');
	$backgroundColour = $core['background_color'] !== '' ? strtoupper($core['background_color']) : $l->t('Nextcloud\'s default');
	$backgroundFact = $plainBackground === true
		? str_replace('{colour}', $backgroundColour, $l->t('{colour}, plain, no image'))
		: str_replace('{colour}', $backgroundColour, $l->t('{colour}, under the background image'));
	if ($core['logoMime'] === '') {
		$logoFact = $l->t('Nextcloud\'s own logo');
	} elseif ($follows === true) {
		$logoFact = $l->t('The logo of the token set');
	} else {
		$logoFact = $l->t('An uploaded logo');
	}
	if ($plainBackground === true) {
		$imageFact = $follows === true ? $l->t('No image, the theme draws the emblem') : $l->t('No image');
	} elseif ($core['backgroundMime'] === '') {
		$imageFact = $l->t('Nextcloud\'s own image');
	} else {
		$imageFact = $l->t('An uploaded image');
	}
	$faviconFact = $core['faviconMime'] !== '' ? $l->t('An uploaded favicon') : $l->t('From the logo, 32 and 180 px');
	// The labels are those of Nextcloud's own form below; an empty value shows what Nextcloud uses then.
	$coreDefaults = $_['coreDefaults'];
	$linkFields = [
		['name', 'text', $l->t('Name'), $l->t('In the title of every page and in email'), $coreDefaults['name']],
		['url', 'url', $l->t('Web link'), $l->t('Where the logo goes on the login page'), $coreDefaults['url']],
		['slogan', 'text', $l->t('Slogan'), $l->t('Thematiq hides it on the login page'), $coreDefaults['slogan']],
		['privacyUrl', 'url', $l->t('Privacy policy link'), $l->t('At the bottom of the login page'), ''],
		['imprintUrl', 'url', $l->t('Legal notice link'), $l->t('At the bottom of the login page, next to the privacy policy link'), ''],
	];
	?>
	<div class="thematiq-core-cards" id="thematiq-core-cards" data-thematiq-core-cards hidden>
		<section class="thematiq-card thematiq-core-card" id="thematiq-core-links" aria-labelledby="thematiq-core-links-title">
			<h2 id="thematiq-core-links-title" class="thematiq-card__title"><?php p($l->t('Name and links')); ?></h2>
			<p class="thematiq-core-card__desc"><?php p($l->t('From Nextcloud itself. Visible to everyone and in the apps on phone and computer.')); ?></p>
			<form class="thematiq-core-links" id="thematiq-core-links-form" novalidate>
				<?php foreach ($linkFields as [$key, $type, $label, $hint, $placeholder]): ?>
					<div class="thematiq-core-links__field thematiq-core-links__field--<?php p($key); ?>">
						<label for="thematiq-core-<?php p($key); ?>"><?php p($label); ?></label>
						<input type="<?php p($type); ?>" id="thematiq-core-<?php p($key); ?>" name="<?php p($key); ?>"
							value="<?php p($core[$key]); ?>" data-saved="<?php p($core[$key]); ?>"
							placeholder="<?php p($placeholder); ?>" maxlength="<?php p($key === 'name' ? '250' : '500'); ?>"
							aria-describedby="thematiq-core-<?php p($key); ?>-hint">
						<span class="thematiq-core-links__hint" id="thematiq-core-<?php p($key); ?>-hint"><?php p($hint); ?></span>
						<!-- Nextcloud's message when it refuses the value; js/admin-core-theming-cards.js fills it. -->
						<span class="thematiq-core-links__error" id="thematiq-core-<?php p($key); ?>-error" hidden></span>
					</div>
				<?php endforeach; ?>
				<div class="thematiq-core-card__actions">
					<span class="settings-hint" id="thematiq-core-links-status" role="status" aria-live="polite"></span>
					<button type="submit" class="button primary"><?php p($l->t('Save')); ?></button>
				</div>
			</form>
		</section>

		<section class="thematiq-card thematiq-core-card" id="thematiq-core-images" aria-labelledby="thematiq-core-images-title">
			<h2 id="thematiq-core-images-title" class="thematiq-card__title"><?php p($l->t('Colours and images')); ?></h2>
			<p class="thematiq-core-card__desc"><?php
				p(str_replace('{set}', $_['activeSetName'], $l->t('Thematiq sets these from the active token set, now {set}. Turn the switch off to choose them yourself.')));
			?></p>
			<!-- The same setting as the switch on General; js/admin-core-theming-cards.js keeps the two in step. -->
			<label class="thematiq-core-switch" for="thematiq-core-follows-mirror">
				<input type="checkbox" class="thematiq-core-switch__input" role="switch" id="thematiq-core-follows-mirror"
					<?php if ($follows === true): ?>checked<?php endif; ?>
					aria-describedby="thematiq-core-follows-mirror-hint">
				<span class="thematiq-core-switch__text">
					<strong><?php p($l->t('Keep the Nextcloud theme in line with the set')); ?></strong>
					<span class="thematiq-core-switch__hint" id="thematiq-core-follows-mirror-hint"><?php
						p($l->t('Nextcloud\'s logo, colours and favicon follow the set, also on the next change. The old theme stays as a version.'));
					?></span>
				</span>
			</label>
			<dl class="thematiq-core-facts">
				<dt><?php p($l->t('Primary colour')); ?></dt>
				<dd><?php p($primaryFact); ?></dd>
				<dt><?php p($l->t('Background colour')); ?></dt>
				<dd><?php p($backgroundFact); ?></dd>
				<dt><?php p($l->t('Logo')); ?></dt>
				<dd><?php p($logoFact); ?></dd>
				<dt><?php p($l->t('Background and login image')); ?></dt>
				<dd><?php p($imageFact); ?></dd>
				<dt><?php p($l->t('Favicon')); ?></dt>
				<dd><?php p($faviconFact); ?></dd>
			</dl>
			<p class="thematiq-core-card__note"><?php
				p($l->t('While the switch is on, Nextcloud\'s fields are locked. A colour you choose here loses to the set on the next change.'));
			?></p>
			<?php // The stock set has no theme of its own to hand Nextcloud; js/admin-core-theming-cards.js follows a change of set.
			$nothingToUpdate = ($_['currentTokenSet'] === \OCA\Thematiq\Service\ActiveTokenSetService::DEFAULT_SET); ?>
			<div class="thematiq-core-card__buttons">
				<button type="button" class="button" id="thematiq-core-update-now"
					<?php if ($nothingToUpdate === true): ?>disabled aria-describedby="thematiq-core-update-now-hint"<?php endif; ?>><?php p($l->t('Update the Nextcloud theme now')); ?></button>
				<button type="button" class="button" id="thematiq-core-back-to-standard"><?php p($l->t('Back to standard Nextcloud')); ?></button>
			</div>
			<p class="settings-hint thematiq-core-card__hint" id="thematiq-core-update-now-hint" <?php if ($nothingToUpdate === false): ?>hidden<?php endif; ?>><?php
				p($l->t('Nothing to update: the active token set is Nextcloud\'s own.'));
			?></p>
			<p class="settings-hint" id="thematiq-core-images-status" role="status" aria-live="polite"></p>
		</section>

		<?php
		$darkLogo = $_['darkLogo'];
		$darkSetFile = $darkLogo['setFile'];
		$darkAsset = $darkLogo['asset'];
		$darkOptions = [
			[
				'set',
				$darkSetFile !== null ? str_replace('{file}', $darkSetFile, $l->t('The logo from the token set ({file})')) : $l->t('The logo from the token set'),
				$darkSetFile !== null ? $l->t('The set supplies a white version; it appears in the dark variant and on the primary colour.') : $l->t('This set has no dark version; the dark variant shows the light logo.'),
			],
			['same', $l->t('The same logo as in the light version'), $l->t('Only if the logo is legible on dark and light.')],
			['custom', $l->t('Your own file'), $l->t('SVG or PNG, at most 2 MB.')],
		];
		?>
		<section class="thematiq-card thematiq-core-card" id="thematiq-core-dark-logo" aria-labelledby="thematiq-core-dark-logo-title">
			<h2 id="thematiq-core-dark-logo-title" class="thematiq-card__title"><?php p($l->t('Dark version of the logo')); ?></h2>
			<form class="thematiq-core-dark-logo" id="thematiq-core-dark-logo-form" data-saved="<?php p($darkLogo['mode']); ?>" novalidate>
				<fieldset class="thematiq-core-dark-logo__choice">
					<legend class="thematiq-core-dark-logo__legend"><?php p($l->t('Logo on a dark background')); ?></legend>
					<?php foreach ($darkOptions as [$value, $label, $hint]): ?>
						<label class="thematiq-core-dark-logo__option" for="thematiq-core-dark-logo-<?php p($value); ?>">
							<input type="radio" name="mode" value="<?php p($value); ?>" id="thematiq-core-dark-logo-<?php p($value); ?>"
								<?php if ($darkLogo['mode'] === $value): ?>checked<?php endif; ?>
								aria-describedby="thematiq-core-dark-logo-<?php p($value); ?>-hint">
							<span class="thematiq-core-dark-logo__text">
								<span class="thematiq-core-dark-logo__label"><?php p($label); ?></span>
								<span class="thematiq-core-dark-logo__hint" id="thematiq-core-dark-logo-<?php p($value); ?>-hint"><?php p($hint); ?></span>
							</span>
						</label>
					<?php endforeach; ?>
				</fieldset>
				<div class="thematiq-core-dark-logo__file" id="thematiq-core-dark-logo-file-row" <?php if ($darkLogo['mode'] !== 'custom'): ?>hidden<?php endif; ?>>
					<label for="thematiq-core-dark-logo-file" class="hidden-visually"><?php p($l->t('Your own file')); ?></label>
					<input type="file" id="thematiq-core-dark-logo-file" accept="image/svg+xml,image/png,.svg,.png">
					<span class="thematiq-core-dark-logo__current" id="thematiq-core-dark-logo-current"><?php
						if ($darkAsset !== null) {
							p($darkAsset['name']);
						}
					?></span>
				</div>
				<div class="thematiq-core-card__actions">
					<span class="settings-hint" id="thematiq-core-dark-logo-status" role="status" aria-live="polite"></span>
					<button type="submit" class="button primary"><?php p($l->t('Save')); ?></button>
				</div>
			</form>
		</section>
	</div>
	<?php // phpcs:enable Squiz.NamingConventions.ValidVariableName.NotCamelCaps ?>

	<!-- Layout: the options TqLayout (#layout) borrows while it is open. -->
	<div class="thematiq-tab" id="thematiq-tab-layout" data-thematiq-tab="layout" role="tabpanel" aria-labelledby="thematiq-tab-button-layout" hidden>
	<?php // phpcs:disable Squiz.NamingConventions.ValidVariableName.NotCamelCaps,Generic.Files.LineLength -- a template reads its parameters from $_; the options keep their markup. ?>
	<div class="thematiq-card-grid">
		<section class="thematiq-card thematiq-layout-card" aria-labelledby="thematiq-layout-title">
			<div class="thematiq-card__head">
				<h2 id="thematiq-layout-title" class="thematiq-card__title"><?php p($l->t('Layout')); ?></h2>
				<a class="thematiq-card__link" href="#layout"><?php p($l->t('All options')); ?></a>
			</div>
			<span class="thematiq-card__lead"><?php p($l->t('Leave empty to follow the theme. Your choice here always wins.')); ?></span>
			<!-- Workplace layout and brand stripe (openspec/changes/zuiddrecht-workplace-theme).
			     Each has three states. "Follow the theme" stores nothing: the option then
			     takes the default the active token set carries in token-sets.json, and a
			     set that carries none keeps the layout it always had. -->
			<div class="nldesign-option">
				<label for="thematiq-workplace-layout">
					<?php p($l->t('Workplace layout')); ?>
				</label>
				<select name="thematiq-workplace-layout" id="thematiq-workplace-layout">
					<option value="" <?php if (in_array($_['workplaceLayout'], ['default', 'light'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="default" <?php if ($_['workplaceLayout'] === 'default'): ?>selected<?php endif; ?>>
						<?php p($l->t('Default')); ?>
					</option>
					<option value="light" <?php if ($_['workplaceLayout'] === 'light'): ?>selected<?php endif; ?>>
						<?php p($l->t('Light top bar')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('The light layout paints the top bar in the main background, with its text colour. A theme can turn it on by itself. Your choice here always wins.')); ?>
				</p>
			</div>

			<div class="nldesign-option">
				<label for="thematiq-brand-stripe">
					<?php p($l->t('Brand stripe under the top bar')); ?>
				</label>
				<select name="thematiq-brand-stripe" id="thematiq-brand-stripe">
					<option value="" <?php if (in_array($_['brandStripe'], ['0', '1'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="1" <?php if ($_['brandStripe'] === '1'): ?>selected<?php endif; ?>>
						<?php p($l->t('On')); ?>
					</option>
					<option value="0" <?php if ($_['brandStripe'] === '0'): ?>selected<?php endif; ?>>
						<?php p($l->t('Off')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('Three colours along the bottom edge of the top bar. The theme sets the colours and their ratio.')); ?>
				</p>
			</div>

			<!-- The newer layout options (openspec/changes/layout-options-navigation-stripe-watermark):
			     where the stripe is drawn, the navigation width, the selected entry's
			     style and the login watermark. Same three states as the two above:
			     an empty value follows the theme. -->
			<div class="nldesign-option">
				<label for="thematiq-brand-stripe-placement">
					<?php p($l->t('Where the brand stripe is drawn')); ?>
				</label>
				<select name="thematiq-brand-stripe-placement" id="thematiq-brand-stripe-placement">
					<option value="" <?php if (in_array($_['brandStripePlacement'], ['header-and-login', 'header', 'login'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="header-and-login" <?php if ($_['brandStripePlacement'] === 'header-and-login'): ?>selected<?php endif; ?>>
						<?php p($l->t('Top bar and login card')); ?>
					</option>
					<option value="header" <?php if ($_['brandStripePlacement'] === 'header'): ?>selected<?php endif; ?>>
						<?php p($l->t('Top bar only')); ?>
					</option>
					<option value="login" <?php if ($_['brandStripePlacement'] === 'login'): ?>selected<?php endif; ?>>
						<?php p($l->t('Login card only')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('Only while the brand stripe is on. A theme that names nothing draws it in both places.')); ?>
				</p>
			</div>

			<div class="nldesign-option">
				<label for="thematiq-brand-stripe-edge">
					<?php p($l->t('Edge of the top bar the brand stripe runs along')); ?>
				</label>
				<select name="thematiq-brand-stripe-edge" id="thematiq-brand-stripe-edge">
					<option value="" <?php if (in_array($_['brandStripeEdge'], ['bottom', 'top'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="bottom" <?php if ($_['brandStripeEdge'] === 'bottom'): ?>selected<?php endif; ?>>
						<?php p($l->t('Bottom edge')); ?>
					</option>
					<option value="top" <?php if ($_['brandStripeEdge'] === 'top'): ?>selected<?php endif; ?>>
						<?php p($l->t('Top edge')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('Only while the brand stripe is on the top bar. A theme that names nothing draws it along the bottom edge.')); ?>
				</p>
			</div>

			<div class="nldesign-option">
				<label for="thematiq-navigation-width-input">
					<?php p($l->t('Navigation width in pixels')); ?>
				</label>
				<input type="number"
					   name="thematiq-navigation-width"
					   id="thematiq-navigation-width-input"
					   min="200"
					   max="480"
					   step="1"
					   placeholder="<?php p($l->t('Follow the theme')); ?>"
					   value="<?php p($_['navigationWidth']); ?>">
				<p class="settings-hint">
					<?php p($l->t('The width of the app navigation, from 200 to 480. Leave it empty to follow the theme; a theme that names none keeps the width Nextcloud gives it.')); ?>
				</p>
			</div>

			<div class="nldesign-option">
				<label for="thematiq-navigation-active-style">
					<?php p($l->t('Selected navigation entry')); ?>
				</label>
				<select name="thematiq-navigation-active-style" id="thematiq-navigation-active-style">
					<option value="" <?php if (in_array($_['navigationActiveStyle'], ['default', 'soft', 'rail'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="default" <?php if ($_['navigationActiveStyle'] === 'default'): ?>selected<?php endif; ?>>
						<?php p($l->t('Default')); ?>
					</option>
					<option value="soft" <?php if ($_['navigationActiveStyle'] === 'soft'): ?>selected<?php endif; ?>>
						<?php p($l->t('Soft tint with a bold label')); ?>
					</option>
					<option value="rail" <?php if ($_['navigationActiveStyle'] === 'rail'): ?>selected<?php endif; ?>>
						<?php p($l->t('Light tint with a straight rail')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('The soft style draws the entry you are on as a light tint of the accent colour, with the accent as its label. A theme without an accent uses its primary colour.')); ?>
				</p>
			</div>

			<div class="nldesign-option">
				<label for="thematiq-login-watermark">
					<?php p($l->t('Login watermark')); ?>
				</label>
				<select name="thematiq-login-watermark" id="thematiq-login-watermark">
					<option value="" <?php if (in_array($_['loginWatermark'], ['0', '1'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="1" <?php if ($_['loginWatermark'] === '1'): ?>selected<?php endif; ?>>
						<?php p($l->t('On')); ?>
					</option>
					<option value="0" <?php if ($_['loginWatermark'] === '0'): ?>selected<?php endif; ?>>
						<?php p($l->t('Off')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('The emblem a theme draws large and faint on the login page, with the light top bar. Off hides it; a theme that names no image shows none either way.')); ?>
				</p>
			</div>

			<!-- The header style (openspec/changes/header-style-workplace): the
			     workplace top bar of the DqHeader board, with the light workplace layout
			     only. Same three states: an empty value follows the theme. -->
			<div class="nldesign-option">
				<label for="thematiq-header-style">
					<?php p($l->t('Top bar style')); ?>
				</label>
				<select name="thematiq-header-style" id="thematiq-header-style">
					<option value="" <?php if (in_array($_['headerStyle'], ['default', 'workplace', 'hairline', 'dark'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="default" <?php if ($_['headerStyle'] === 'default'): ?>selected<?php endif; ?>>
						<?php p($l->t('Default')); ?>
					</option>
					<option value="workplace" <?php if ($_['headerStyle'] === 'workplace'): ?>selected<?php endif; ?>>
						<?php p($l->t('Workplace, with your name and role')); ?>
					</option>
					<option value="hairline" <?php if ($_['headerStyle'] === 'hairline'): ?>selected<?php endif; ?>>
						<?php p($l->t('Hairline, with the logo and a search button')); ?>
					</option>
					<option value="dark" <?php if ($_['headerStyle'] === 'dark'): ?>selected<?php endif; ?>>
						<?php p($l->t('Dark, with your name and role on the theme colour')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('Only with the light workplace layout. The workplace bar drops the logo and the app name. It shows your name and the role from your profile.')); ?>
				</p>
			</div>

			<!-- Which logo the brand block at the start of the workplace bar draws
			     (openspec/specs/workplace-header-brand). An empty value follows the theme. -->
			<div class="nldesign-option">
				<label for="thematiq-workplace-bar-logo">
					<?php p($l->t('Logo in the workplace top bar')); ?>
				</label>
				<select name="thematiq-workplace-bar-logo" id="thematiq-workplace-bar-logo">
					<option value="" <?php if (in_array($_['workplaceBarLogo'], ['emblem', 'wordmark', 'none'], true) === false): ?>selected<?php endif; ?>>
						<?php p($l->t('Follow the theme')); ?>
					</option>
					<option value="emblem" <?php if ($_['workplaceBarLogo'] === 'emblem'): ?>selected<?php endif; ?>>
						<?php p($l->t('Emblem')); ?>
					</option>
					<option value="wordmark" <?php if ($_['workplaceBarLogo'] === 'wordmark'): ?>selected<?php endif; ?>>
						<?php p($l->t('Full logo')); ?>
					</option>
					<option value="none" <?php if ($_['workplaceBarLogo'] === 'none'): ?>selected<?php endif; ?>>
						<?php p($l->t('No logo')); ?>
					</option>
				</select>
				<p class="settings-hint">
					<?php p($l->t('Only with a workplace top bar. The full logo is the header logo you uploaded in Theming. A theme that names nothing shows the emblem.')); ?>
				</p>
			</div>

			<!-- Primary drives every component — the deliberate opt-out of per-component
			     theming (openspec/specs/component-tokens/spec.md). Off by default, and
			     that is not a behaviour change: with no per-component value stored the
			     component tokens already resolve to the brand primary. Turning it on
			     emits css/primary-lock.css, which forces them back to the brand value,
			     and locks the colour controls the primary now owns. Stored values are
			     kept, so turning it off restores them. -->
			<div class="nldesign-option">
				<input type="checkbox"
					   name="nldesign-primary-drives-components"
					   id="nldesign-primary-drives-components"
					   class="checkbox"
					   <?php if ($_['primaryDrivesComponents'] === true): ?>checked<?php endif; ?>>
				<label for="nldesign-primary-drives-components">
					<?php p($l->t('Let the primary colour drive every component')); ?>
				</label>
				<p class="settings-hint">
					<?php p($l->t('While this is on, the brand primary overrules any colour set on an individual component, and those controls are locked. Switching it off gives each component its own colour back.')); ?>
				</p>
			</div>
			<!-- Hide Slogan/Payoff Option -->
			<div class="nldesign-option">
				<input type="checkbox"
					   name="nldesign-hide-slogan"
					   id="nldesign-hide-slogan"
					   class="checkbox"
					   aria-describedby="nldesign-hide-slogan-help"
					   <?php if ($_['hideSlogan'] === true): ?>checked<?php endif; ?>>
				<label for="nldesign-hide-slogan">
					<?php p($l->t('Hide the Nextcloud slogan on the login page')); ?>
				</label>
				<p class="settings-hint" id="nldesign-hide-slogan-help">
					<?php p($l->t('The slogan line at the foot of the login page. Off: the login page shows it.')); ?>
				</p>
			</div>

			<!-- Show titles in the top bar (apps-menu-show-titles REQ-TQMT-005, board TqLayout): the
			     administrator's menu setting topBarTitles, saved at once by js/admin-layout-panel.js
			     through the menu defaults. It works with the workplace and the classic menu. -->
			<div class="nldesign-option thematiq-menu-switch">
				<input type="checkbox"
					   name="nldesign-show-menu-labels"
					   id="nldesign-show-menu-labels"
					   class="checkbox"
					   role="switch"
					   data-menu-key="topBarTitles"
					   aria-describedby="nldesign-show-menu-labels-help"
					   <?php if ($_['showMenuLabels'] === true): ?>checked<?php endif; ?>>
				<label for="nldesign-show-menu-labels">
					<?php p($l->t('Show titles in the top bar')); ?>
				</label>
				<p class="settings-hint" id="nldesign-show-menu-labels-help"><?php p($l->t('The name next to the icon of every pinned app in the top bar. Off: icons only, the name appears as a tooltip.')); ?></p>
				<p class="hidden-visually thematiq-create-switches__live" role="status" aria-live="polite"></p>
				<p class="thematiq-create-switches__alert" role="alert" hidden></p>
			</div>
		</section>
	</div>
	<?php // phpcs:enable Squiz.NamingConventions.ValidVariableName.NotCamelCaps,Generic.Files.LineLength ?>

	<!-- The external apps of the apps menu live in the menu settings
	     (apps-menu-create-pins-settings); this block only points there. -->
	<div class="nldesign-external-apps" id="nldesign-external-apps" style="margin-top:2em">
		<h3><?php p($l->t('External apps in the apps menu')); ?></h3>
		<p class="settings-hint">
			<?php p($l->t('Add, change or remove external apps in the apps menu: Menu settings, Menu items.')); ?>
		</p>
	</div>
	</div>

	<!-- Lettering and dark variant (TqAdminFonts): Website: lettering and Dark variant;
	     Fonts, the dark panel and the Contrast report open from the row under the head. -->
	<div class="thematiq-tab" id="thematiq-tab-typography" data-thematiq-tab="typography" role="tabpanel"
		aria-labelledby="thematiq-tab-button-typography" hidden>
	<?php // phpcs:disable Squiz.NamingConventions.ValidVariableName.NotCamelCaps,Generic.Files.LineLength -- a template reads its parameters from $_; the options keep their markup. ?>
	<div class="thematiq-card-grid">
		<div class="thematiq-card-column">
			<!-- The four cards of TqAdminFonts. js/admin-website-lettering.js fills the lettering table;
			     js/admin-typography-cards.js fills Typefaces, the Dark variant facts and the Contrast report figures. -->
			<section class="thematiq-card thematiq-lettering-card" id="thematiq-website-lettering" aria-labelledby="thematiq-lettering-title">
				<h2 id="thematiq-lettering-title" class="thematiq-card__title"><?php p($l->t('Website: lettering')); ?></h2>
				<span class="thematiq-card__lead"><?php p($l->t('The portaliq website reads these sizes from the token set.')); ?></span>
				<table class="thematiq-lettering">
					<thead>
						<tr>
							<th scope="col"><?php p($l->t('Role')); ?></th>
							<th scope="col"><?php p($l->t('Size')); ?></th>
							<th scope="col"><?php p($l->t('Weight')); ?></th>
							<th scope="col"><?php p($l->t('Preview')); ?></th>
						</tr>
					</thead>
					<tbody></tbody>
				</table>
				<div class="thematiq-typography__foot">
					<a class="thematiq-lettering__link" target="_blank" rel="noopener noreferrer"><?php p($l->t('In the token set')); ?><span class="thematiq-page-header__icon thematiq-page-header__icon--external" aria-hidden="true"></span><span class="hidden-visually"> <?php p($l->t('(opens in a new tab)')); ?></span></a>
				</div>
			</section>
			<!-- Typefaces: the faces in use, the uploaded fonts and the library, with the ways in to the Fonts panel (#fonts). -->
			<section class="thematiq-card thematiq-fonts-card" id="thematiq-typefaces" aria-labelledby="thematiq-fonts-card-title">
				<h2 id="thematiq-fonts-card-title" class="thematiq-card__title"><?php p($l->t('Typefaces')); ?></h2>
				<span class="thematiq-card__lead"><?php p($l->t('Your own fonts for headings and body text, or a font from the library of approved government typefaces.')); ?></span>
				<dl class="thematiq-typography__facts thematiq-typefaces__facts"></dl>
				<div class="thematiq-typefaces__uploads" role="list" hidden></div>
				<div class="thematiq-typography__foot">
					<a class="button primary" href="#fonts"><?php p($l->t('Upload font')); ?></a>
					<a class="button" href="#fonts"><?php p($l->t('Manage fonts')); ?></a>
				</div>
			</section>
			<section class="thematiq-card thematiq-dark-card" id="thematiq-dark-card" aria-labelledby="thematiq-dark-title">
				<h2 id="thematiq-dark-title" class="thematiq-card__title"><?php p($l->t('Dark variant')); ?></h2>
				<span class="thematiq-card__lead"><?php p($l->t('Generated from the light tokens of the active set, adjustable per token.')); ?></span>
				<!-- Dark mode variants: instance-wide toggle for the generated dark stylesheets
				     (openspec/specs/dark-mode/spec.md). It never touches the Nextcloud dark/light/system
				     choice; js/admin.js saves it when it changes. -->
				<label class="thematiq-typography__switch" for="nldesign-dark-variants">
					<input type="checkbox" role="switch"
						   name="nldesign-dark-variants"
						   id="nldesign-dark-variants"
						   class="thematiq-typography__switch-input"
						   aria-describedby="nldesign-dark-variants-hint"
						   <?php if ($_['darkVariantsEnabled'] === true): ?>checked<?php endif; ?>>
					<span class="thematiq-typography__switch-text">
						<strong><?php p($l->t('Turn on the dark variant of the active token set')); ?></strong>
						<span class="thematiq-typography__hint" id="nldesign-dark-variants-hint"><?php p($l->t('Follows the choice Nextcloud already makes, system, light or dark, and never changes it.')); ?></span>
					</span>
				</label>
				<dl class="thematiq-typography__facts thematiq-dark-card__facts"></dl>
				<div class="thematiq-typography__foot">
					<button type="button" class="button primary" id="thematiq-dark-variants-save"><?php p($l->t('Save')); ?></button>
					<a class="button" href="#dark"><?php p($l->t('View and adjust the dark variant')); ?></a>
				</div>
			</section>
			<!-- Contrast report: the four figures of the report, its downloads and the way in to the panel (#contrast). -->
			<section class="thematiq-card thematiq-contrast-card" id="thematiq-contrast-card" aria-labelledby="thematiq-contrast-card-title">
				<h2 id="thematiq-contrast-card-title" class="thematiq-card__title"><?php p($l->t('Contrast report')); ?></h2>
				<span class="thematiq-card__lead"><?php p($l->t('Proof of the colour contrast of the active token set, for the accessibility statement.')); ?></span>
				<dl class="thematiq-contrast-card__figures"></dl>
				<div class="thematiq-contrast-card__buttons">
					<button type="button" class="button" data-thematiq-download="markdown"><?php p($l->t('Download as Markdown')); ?></button>
					<button type="button" class="button" data-thematiq-download="json"><?php p($l->t('Download as JSON')); ?></button>
					<a class="button" href="#contrast"><?php p($l->t('Open report')); ?></a>
				</div>
			</section>
		</div>
	</div>
	<?php // phpcs:enable Squiz.NamingConventions.ValidVariableName.NotCamelCaps,Generic.Files.LineLength ?>
	</div>


	<?php // phpcs:disable Squiz.NamingConventions.ValidVariableName.NotCamelCaps,Generic.Files.LineLength -- a template reads its parameters from $_; the panel keeps the board's markup. ?>
	<!-- Layout and options (TqLayout), a panel of this page at #layout (design.md).
	     The slots borrow the Layout card's options while the panel is open;
	     js/admin-layout-panel.js adds what the theme says and the session's changes. -->
	<section class="thematiq-panel thematiq-layout-panel" data-thematiq-panel="layout" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<form class="thematiq-panel__main" aria-label="<?php p($l->t('Layout and options')); ?>">
				<section class="thematiq-card thematiq-panel__card">
					<h2 class="thematiq-panel__card-title"><?php p($l->t('Workspace')); ?></h2>
					<div data-thematiq-slot="thematiq-workplace-layout"></div>
					<div data-thematiq-slot="thematiq-header-style"></div>
					<div data-thematiq-slot="thematiq-workplace-bar-logo"></div>
				</section>
				<section class="thematiq-card thematiq-panel__card">
					<h2 class="thematiq-panel__card-title"><?php p($l->t('Menu')); ?></h2>
					<div data-thematiq-slot="thematiq-navigation-active-style"></div>
					<div data-thematiq-slot="thematiq-navigation-width-input"></div>
					<div data-thematiq-slot="nldesign-show-menu-labels"></div>
					<!-- The quick actions for everyone (quick-actions-toggles REQ-TQQT-003, board TqLayout):
					     saved at once by js/admin-layout-panel.js; people can change both in Menu settings. -->
					<?php $classicMenu = ($_['menuStyle'] === 'classic'); ?>
					<div class="thematiq-create-switches"<?php if ($classicMenu === true): ?> data-classic-menu<?php endif; ?>>
						<?php foreach (['showCreateButton' => [$l->t('Create button in the top bar'), $l->t('The plus button before the notifications, on every page.')], 'showCreateRow' => [$l->t('Create row in the apps menu'), $l->t('The Create row at the bottom of the menu.')]] as $menuKey => $menuText): ?>
						<div class="nldesign-option">
							<input type="checkbox" class="checkbox" role="switch"
								   id="thematiq-<?php p($menuKey); ?>"
								   data-menu-key="<?php p($menuKey); ?>"
								   aria-describedby="thematiq-<?php p($menuKey); ?>-help<?php if ($classicMenu === true): ?> thematiq-create-switches-classic<?php endif; ?>"
								   <?php if ($_[$menuKey] === true): ?>checked<?php endif; ?>
								   <?php if ($classicMenu === true): ?>disabled<?php endif; ?>>
							<label for="thematiq-<?php p($menuKey); ?>"><?php p($menuText[0]); ?></label>
							<p class="settings-hint" id="thematiq-<?php p($menuKey); ?>-help"><?php p($menuText[1]); ?></p>
						</div>
						<?php endforeach; ?>
						<!-- The contacts menu for everyone (top-bar-contacts-switch REQ-TQCM-002, board TqLayout):
						     works with the classic menu too, so it is never disabled. -->
						<div class="nldesign-option">
							<input type="checkbox" class="checkbox" role="switch"
								   id="thematiq-showContactsMenu"
								   data-menu-key="showContactsMenu"
								   data-any-menu-style
								   aria-describedby="thematiq-showContactsMenu-help"
								   <?php if ($_['showContactsMenu'] === true): ?>checked<?php endif; ?>>
							<label for="thematiq-showContactsMenu"><?php p($l->t('Contacts button in the top bar')); ?></label>
							<p class="settings-hint" id="thematiq-showContactsMenu-help"><?php p($l->t('The address book next to the notifications. This is the default; off leaves the button out, the Contacts app stays in the apps menu.')); ?></p>
						</div>
						<p class="settings-hint thematiq-create-switches__note"><?php p($l->t('People can change these for themselves in Menu settings.')); ?></p>
						<?php if ($classicMenu === true): ?>
						<p class="settings-hint" id="thematiq-create-switches-classic"><?php p($l->t('Only with the workplace menu.')); ?></p>
						<?php endif; ?>
						<p class="hidden-visually thematiq-create-switches__live" role="status" aria-live="polite"></p>
						<p class="thematiq-create-switches__alert" role="alert" hidden></p>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card">
					<h2 class="thematiq-panel__card-title"><?php p($l->t('Brand stripe and login page')); ?></h2>
					<div data-thematiq-slot="thematiq-brand-stripe"></div>
					<div data-thematiq-slot="thematiq-brand-stripe-placement"></div>
					<div data-thematiq-slot="thematiq-login-watermark"></div>
					<div data-thematiq-slot="nldesign-hide-slogan"></div>
				</section>
				<?php if (is_file(__DIR__.'/../../js/vendor/loginGridEditor.js') === true) : ?>
				<?php script('thematiq', 'vendor/loginGridEditor'); ?>
				<section class="thematiq-card thematiq-panel__card thematiq-login-grid-card" aria-labelledby="thematiq-login-grid-title">
					<h2 class="thematiq-panel__card-title" id="thematiq-login-grid-title"><?php p($l->t('Login page widgets')); ?></h2>
					<p class="settings-hint"><?php p($l->t('News, a notice, links, an image, figures or opening hours beside the login form, per theme. Visitors who are not logged in see them, so put nothing confidential here.')); ?></p>
					<div id="thematiq-login-grid-editor" data-active-set="<?php p($_['currentTokenSet']); ?>"></div>
				</section>
				<?php endif; ?>
				<section class="thematiq-card thematiq-panel__card">
					<h2 class="thematiq-panel__card-title"><?php p($l->t('Icons, colour and website')); ?></h2>
					<div data-thematiq-slot="nldesign-primary-drives-components"></div>
					<div data-thematiq-slot="nldesign-dark-variants"></div>
					<div class="thematiq-panel__fact">
						<div class="thematiq-panel__fact-text">
							<span class="thematiq-panel__fact-label"><?php p($l->t('Icon set')); ?></span>
							<span class="thematiq-panel__fact-hint"><?php p($l->t('Source: the active design system. Changed with occ, not on this page.')); ?></span>
						</div>
						<div class="thematiq-panel__fact-value">
							<?php if (empty($_['activeIconPacks']) === true): ?>
								<span><?php p($l->t('None')); ?></span>
							<?php else: ?>
								<span><?php p(implode(', ', $_['activeIconPacks'])); ?></span>
							<?php endif; ?>
						</div>
					</div>
					<div class="thematiq-panel__fact">
						<div class="thematiq-panel__fact-text">
							<span class="thematiq-panel__fact-label"><?php p($l->t('Website')); ?></span>
							<span class="thematiq-panel__fact-hint"><?php p($l->t('The website reads its lettering, buttons and columns from the token set.')); ?></span>
						</div>
						<div class="thematiq-panel__fact-value">
							<span class="thematiq-layout-panel__website"></span>
							<a class="thematiq-layout-panel__website-link" target="_blank" rel="noopener noreferrer"><?php p($l->t('In the token set')); ?><span class="thematiq-page-header__icon thematiq-page-header__icon--external" aria-hidden="true"></span><span class="hidden-visually"> <?php p($l->t('(opens in a new tab)')); ?></span></a>
						</div>
					</div>
					<div class="thematiq-panel__fact">
						<div class="thematiq-panel__fact-text">
							<span class="thematiq-panel__fact-label"><?php p($l->t('Dark variant')); ?></span>
							<span class="thematiq-panel__fact-hint"><?php p($l->t('Generated from the light tokens, adjustable per token.')); ?></span>
						</div>
						<div class="thematiq-panel__fact-value">
							<span class="thematiq-layout-panel__dark-version" hidden></span>
							<a href="#dark"><?php p($l->t('Open dark variant')); ?></a>
						</div>
					</div>
				</section>
			</form>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('This session')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-layout-panel__session" aria-labelledby="thematiq-layout-session-title">
					<div class="thematiq-panel__card-head">
						<h2 id="thematiq-layout-session-title" class="thematiq-panel__card-title"><?php p($l->t('Changes in this session')); ?></h2>
						<span class="thematiq-panel__count">0</span>
					</div>
					<span class="thematiq-layout-panel__summary"></span>
					<div class="thematiq-layout-panel__changes"></div>
					<span class="thematiq-panel__fact-hint"><?php p($l->t('Save puts them live for everyone and writes a line in the log.')); ?></span>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-layout-environment-title">
					<h2 id="thematiq-layout-environment-title" class="thematiq-panel__card-title"><?php p($l->t('Environment marker')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Show which environment someone works in: test, acceptance or production. A band in the top bar, with the name in it.')); ?></p>
					<a href="#environment" class="thematiq-bundle-panel__link"><?php p($l->t('Set up the environment marker')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-layout-assistant-title">
					<h2 id="thematiq-layout-assistant-title" class="thematiq-panel__card-title"><?php p($l->t('AI assistant')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Show which AI assistant the organisation approved: name and logo at the foot of the assistant panel in the apps.')); ?></p>
					<a href="#assistant" class="thematiq-bundle-panel__link"><?php p($l->t('Set up the AI assistant')); ?></a>
				</section>
			</aside>
		</div>
	</section>

	<!-- Dark variant (TqDark), a panel of this page at #dark (design.md).
	     js/admin-dark-panel.js draws the previews, the tokens and the contrast check
	     from the active set's light and generated dark token files. -->
	<section class="thematiq-panel thematiq-dark-panel" data-thematiq-panel="dark" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-dark-panel__previews"></div>
		<div class="thematiq-panel__columns">
			<section class="thematiq-card thematiq-panel__card thematiq-dark-panel__tokens" aria-labelledby="thematiq-dark-tokens-title">
				<div class="thematiq-dark-panel__tokens-head">
					<div class="thematiq-dark-panel__tokens-intro">
						<h2 id="thematiq-dark-tokens-title" class="thematiq-panel__card-title"><?php p($l->t('Tokens, light next to dark')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-dark-panel__measured"></span>
					</div>
					<label class="thematiq-dark-panel__filter"><input type="checkbox" class="thematiq-dark-panel__only-warnings"> <?php p($l->t('Warnings only')); ?></label>
				</div>
				<div class="thematiq-dark-panel__rows" role="table" aria-labelledby="thematiq-dark-tokens-title"></div>
			</section>
			<aside class="thematiq-panel__aside thematiq-dark-panel__aside">
				<section class="thematiq-card thematiq-panel__card thematiq-dark-panel__check" aria-labelledby="thematiq-dark-check-title">
					<h2 id="thematiq-dark-check-title" class="thematiq-panel__card-title thematiq-dark-panel__aside-title"><?php p($l->t('Contrast check')); ?></h2>
					<strong class="thematiq-dark-panel__score"></strong>
					<span class="thematiq-panel__fact-hint thematiq-dark-panel__score-line"><?php p($l->t('text and border colours meet their standard in dark')); ?></span>
					<span class="thematiq-dark-panel__bar"><span></span></span>
					<ul class="thematiq-dark-panel__problems"></ul>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-dark-panel__how" aria-labelledby="thematiq-dark-how-title">
					<h2 id="thematiq-dark-how-title" class="thematiq-panel__card-title thematiq-dark-panel__aside-title"><?php p($l->t('How it works')); ?></h2>
					<ol class="thematiq-dark-panel__steps">
						<li><span>1</span><span><?php p($l->t('The generator reads the light tokens of the set and works out a dark value per colour that keeps its contrast.')); ?></span></li>
						<li><span>2</span><span><?php p($l->t('Your own dark values come first. In the token editor, an empty dark field stays derived from the light value.')); ?></span></li>
						<li><span>3</span><span><?php p($l->t('The dark stylesheet follows the choice Nextcloud makes for system, light or dark.')); ?></span></li>
						<li><span>4</span><span><?php p($l->t('The logo changes along: in dark the set shows its dark logo when it has one. Without a dark logo the light one stays.')); ?></span></li>
						<li><span>5</span><span><?php p($l->t('The High contrast set also follows the operating system: with the preference for more contrast it gets stronger, and with forced colours it leaves the system colours alone.')); ?></span></li>
					</ol>
					<div class="thematiq-dark-panel__toggle" data-thematiq-slot="nldesign-dark-variants"></div>
				</section>
			</aside>
		</div>
	</section>

	<!-- A token set from the inside (TqTokenSet), a panel of this page at #set/<id> (design.md),
	     opened from a row of the Token sets table. js/admin-token-set-panel.js draws the tokens,
	     the sample and the facts from the set's token file and its generated dark file. -->
	<section class="thematiq-panel thematiq-set-panel" data-thematiq-panel="set" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main thematiq-set-panel__main">
				<div class="thematiq-set-panel__tabs" role="tablist" aria-label="<?php p($l->t('Parts of the token set')); ?>"></div>
				<section class="thematiq-card thematiq-panel__card thematiq-set-panel__tokens" id="thematiq-set-tokens" role="tabpanel">
					<div class="thematiq-set-panel__tools">
						<label class="thematiq-set-panel__search-wrap">
							<span class="hidden-visually"><?php p($l->t('Search tokens')); ?></span>
							<input type="search" class="thematiq-set-panel__search" placeholder="<?php p($l->t('Name, variable or colour')); ?>">
						</label>
						<span class="thematiq-set-panel__summary" role="status"></span>
					</div>
					<!-- data-compdiff-exempt: TqTokenSet draws these lists at sample length; compdiff --exempt sample-list leaves them out on both sides. -->
					<div class="thematiq-set-panel__groups" data-compdiff-exempt="sample-list"></div>
				</section>
			</div>
			<aside class="thematiq-panel__aside thematiq-set-panel__aside">
				<section class="thematiq-card thematiq-panel__card thematiq-set-panel__preview" aria-labelledby="thematiq-set-preview-title">
					<div class="thematiq-panel__card-head">
						<h2 id="thematiq-set-preview-title" class="thematiq-panel__card-title"><?php p($l->t('Preview')); ?></h2>
						<div class="thematiq-set-panel__modes" role="group" aria-label="<?php p($l->t('Light or dark')); ?>">
							<button type="button" class="thematiq-set-panel__mode" data-mode="light" aria-pressed="true"><?php p($l->t('Light')); ?></button>
							<button type="button" class="thematiq-set-panel__mode" data-mode="dark" aria-pressed="false"><?php p($l->t('Dark')); ?></button>
						</div>
					</div>
					<div class="thematiq-set-panel__frame" aria-hidden="true">
						<div class="thematiq-set-panel__frame-bar"><img class="thematiq-set-panel__frame-emblem" alt="" hidden><span class="thematiq-set-panel__frame-app"><?php p($l->t('Cases')); ?></span><span class="thematiq-set-panel__frame-user">PJ</span></div>
						<div class="thematiq-set-panel__frame-body">
							<div class="thematiq-set-panel__frame-nav">
								<span class="thematiq-set-panel__frame-active"><?php p($l->t('All cases')); ?></span>
								<span><?php p($l->t('Tasks')); ?></span>
								<span><?php p($l->t('Contacts')); ?></span>
							</div>
							<div class="thematiq-set-panel__frame-main">
								<div class="thematiq-set-panel__frame-card">
									<strong><?php p($l->t('Cycle path lighting')); ?></strong>
									<span class="thematiq-set-panel__frame-muted"><?php p($l->t('2026-0082 · via the website')); ?></span>
									<span class="thematiq-set-panel__frame-badges"><span class="thematiq-set-panel__frame-info"><?php p($l->t('In progress')); ?></span><span class="thematiq-set-panel__frame-alert"><?php p($l->t('Deadline passed')); ?></span></span>
									<span class="thematiq-set-panel__frame-link"><?php p($l->t('View documents')); ?></span>
								</div>
								<div class="thematiq-set-panel__frame-actions"><span class="thematiq-set-panel__frame-button"><?php p($l->t('Save')); ?></span><span class="thematiq-set-panel__frame-secondary"><?php p($l->t('Cancel')); ?></span></div>
							</div>
						</div>
					</div>
					<span class="thematiq-panel__fact-hint"><?php p($l->t('Drawn with the tokens of this set. Nothing changes for anyone until you use the set.')); ?></span>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-set-panel__stripe" aria-labelledby="thematiq-set-stripe-title" hidden>
					<h2 id="thematiq-set-stripe-title" class="thematiq-panel__card-title thematiq-set-panel__aside-title"><?php p($l->t('Brand stripe')); ?></h2>
					<div class="thematiq-set-panel__stripe-bar" aria-hidden="true"></div>
					<span class="thematiq-set-panel__stripe-line"></span>
					<span class="thematiq-panel__fact-hint thematiq-set-panel__stripe-where"></span>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-set-panel__about" aria-labelledby="thematiq-set-about-title">
					<h2 id="thematiq-set-about-title" class="thematiq-panel__card-title thematiq-set-panel__aside-title"><?php p($l->t('About this set')); ?></h2>
					<dl class="thematiq-set-panel__facts"></dl>
					<div class="thematiq-set-panel__links">
						<a href="#components" class="thematiq-set-panel__components-link"><?php p($l->t('View components and tokens')); ?></a>
						<a href="#dark" class="thematiq-set-panel__dark-link"><?php p($l->t('View dark variant')); ?></a>
						<a href="#" class="thematiq-set-panel__download"><?php p($l->t('Download token overview')); ?></a>
					</div>
				</section>
			</aside>
		</div>
		<div class="thematiq-set-panel__licences" data-thematiq-slot="nldesign-set-licences"></div>
	</section>

	<!-- Components and tokens (TqComponents), a panel of this page at #components (design.md);
	     #components/own opens it on Your components (TqOwnComponent). The token editor and the preview
	     live here only; js/playground.js builds the component selector in front of the preview. -->
	<section class="thematiq-panel thematiq-components-panel" id="thematiq-panel-components" data-thematiq-panel="components" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-components-panel__columns">
			<div class="thematiq-components-panel__instrument">
				<div class="nldesign-preview" id="nldesign-preview">
					<div class="nldesign-preview-head">
						<h3><?php p($l->t('Preview')); ?></h3>
						<div class="nldesign-preview-switch" role="tablist" aria-label="<?php p($l->t('Preview view')); ?>">
							<button type="button" class="nldesign-preview-switch-btn active" data-view="app" role="tab" id="nldesign-preview-tab-app" aria-selected="true"><?php p($l->t('App')); ?></button>
							<button type="button" class="nldesign-preview-switch-btn" data-view="login" role="tab" id="nldesign-preview-tab-login" aria-selected="false" tabindex="-1"><?php p($l->t('Login')); ?></button>
						</div>
					</div>

					<!-- App-shell preview: it mirrors the REAL Nextcloud shell, because that is
					     what an admin compares it against.
					       - the header bar spans the full width and sits on the page
					         background, with the app menu on the left and the account
					         glyphs on the right;
					       - the content CONTAINER is inset from the page background and
					         clips the navigation and the app content into one rounded
					         rectangle (Nextcloud's `#content`, `--body-container-radius`);
					       - navigation entries are full-width pills carrying an icon and a
					         label, grouped under captions, and the selected one is FILLED
					         with the primary colour and labelled in its paired text colour
					         (`--border-radius-pill`, `--color-primary-element`);
					       - the app sidebar is a real panel with a heading and a close
					         control, not a second strip of grey lines.
					     Captions and body text are drawn as bars rather than words on
					     purpose: the shell is a scale model, and only the roles that carry a
					     token need to be legible. -->
					<div class="nldesign-preview-stage" data-view="app">
						<div class="nl-mini">
							<div class="nl-mini__navbar">
								<span class="nl-mini__logo"></span>
								<span class="nl-mini__navitem nl-mini__navitem--active"></span>
								<span class="nl-mini__navitem"></span>
								<span class="nl-mini__navitem"></span>
								<span class="nl-mini__navspacer"></span>
								<span class="nl-mini__navglyph"></span>
								<span class="nl-mini__navglyph"></span>
								<span class="nl-mini__avatar"><i class="nl-mini__avatar-status"></i></span>
							</div>
							<div class="nl-mini__body">
								<nav class="nl-mini__menu">
									<span class="nl-mini__caption"></span>
									<span class="nl-mini__menuitem nl-mini__menuitem--active"><i class="nl-mini__menuicon"></i><?php p($l->t('Dashboard')); ?></span>
									<span class="nl-mini__menuitem"><i class="nl-mini__menuicon"></i><?php p($l->t('Orders')); ?></span>
									<span class="nl-mini__menuitem"><i class="nl-mini__menuicon"></i><?php p($l->t('Reports')); ?></span>
									<span class="nl-mini__caption"></span>
									<span class="nl-mini__menuitem"><i class="nl-mini__menuicon"></i><?php p($l->t('Settings')); ?></span>
								</nav>
								<main class="nl-mini__content">
									<!-- Breadcrumbs: a link crumb, a hovered one, and the
									     current one, split by separators. -->
									<div class="nl-mini__crumbs">
										<span class="nl-mini__crumb"><?php p($l->t('Home')); ?></span>
										<span class="nl-mini__crumb-sep">›</span>
										<span class="nl-mini__crumb nl-mini__crumb--hover"><?php p($l->t('Orders')); ?></span>
										<span class="nl-mini__crumb-sep">›</span>
										<span class="nl-mini__crumb nl-mini__crumb--current">2026</span>
									</div>
									<div class="nl-mini__widget">
										<div class="nl-mini__widget-head"><?php p($l->t('Orders')); ?><span class="nl-mini__star" aria-hidden="true">★</span></div>
										<!-- A table with its header labels, row rules, a zebra
										     row and a hovered row. -->
										<table class="nl-mini__table">
											<thead><tr><th scope="col"><?php p($l->t('Name')); ?></th><th scope="col"><?php p($l->t('Date')); ?></th><th scope="col"><?php p($l->t('Status')); ?></th></tr></thead>
											<tbody>
												<tr><td></td><td></td><td><span class="nl-mini__pill nl-mini__pill--primary"></span></td></tr>
												<tr class="is-zebra"><td></td><td></td><td><span class="nl-mini__pill nl-mini__pill--warning"></span></td></tr>
												<tr class="is-hover"><td></td><td></td><td><span class="nl-mini__pill nl-mini__pill--info"></span></td></tr>
											</tbody>
										</table>
										<!-- A form row: a text field, a checked checkbox and a
										     progress bar. -->
										<div class="nl-mini__form">
											<span class="nl-mini__input"><span class="nl-mini__input-text"></span></span>
											<span class="nl-mini__check"></span>
											<span class="nl-mini__progress"><i class="nl-mini__progress-fill"></i></span>
										</div>
									</div>
								</main>
								<aside class="nl-mini__sidebar">
									<div class="nl-mini__sidebar-head"><?php p($l->t('Details')); ?><span class="nl-mini__sidebar-close"></span></div>
									<!-- The tab strip: its rule is the sidebar's divider, the
									     open tab's underline its active colour. -->
									<span class="nl-mini__sidebar-tabs"><span class="nl-mini__sidebar-tab nl-mini__sidebar-tab--active"></span><span class="nl-mini__sidebar-tab"></span></span>
									<span class="nl-mini__line"></span>
									<span class="nl-mini__line nl-mini__line--short"></span>
									<span class="nl-mini__line"></span>
								</aside>
							</div>
							<div class="nl-mini__modal-overlay">
								<div class="nl-mini__modal">
									<div class="nl-mini__modal-head"><?php p($l->t('Dialog')); ?><span class="nl-mini__counter">12</span></div>
									<div class="nl-mini__modal-body">
										<!-- Typography: a heading, body text with a link, then the
										     muted and status texts, each painted from its own token
										     (css/admin.css). Plain elements on purpose: a real h3 or
										     p takes the design system's full-page font sizes. -->
										<div class="nl-mini__type">
											<div class="nl-mini__type-heading"><?php p($l->t('Heading')); ?></div>
											<div class="nl-mini__type-paragraph"><?php p($l->t('Body text of a page, with')); ?> <a href="#" class="nl-mini__type-link"><?php p($l->t('a link')); ?></a>.</div>
											<div class="nl-mini__type-row">
												<span class="nl-mini__type-muted"><?php p($l->t('Muted')); ?></span>
												<span class="nl-mini__type-light"><?php p($l->t('Light')); ?></span>
												<span class="nl-mini__type-lighter"><?php p($l->t('Lighter')); ?></span>
											</div>
											<div class="nl-mini__type-row">
												<span class="nl-mini__type-error"><?php p($l->t('Error')); ?></span>
												<span class="nl-mini__type-warning"><?php p($l->t('Warning')); ?></span>
												<span class="nl-mini__type-success"><?php p($l->t('Success')); ?></span>
											</div>
										</div>
										<!-- One note card of each type, each painted from its own
										     note card tokens. -->
										<div class="nl-mini__notes">
											<span class="nl-mini__note nl-mini__note--info"><i class="nl-mini__note-icon"></i><span class="nl-mini__note-text"></span></span>
											<span class="nl-mini__note nl-mini__note--warning"><i class="nl-mini__note-icon"></i><span class="nl-mini__note-text"></span></span>
											<span class="nl-mini__note nl-mini__note--error"><i class="nl-mini__note-icon"></i><span class="nl-mini__note-text"></span></span>
											<span class="nl-mini__note nl-mini__note--success"><i class="nl-mini__note-icon"></i><span class="nl-mini__note-text"></span></span>
										</div>
									</div>
									<div class="nl-mini__modal-actions">
										<!-- The five NcButton variants, each painted from its own
										     component tokens (css/admin.css), so the dialog is a
										     small overview of every button an admin can theme. -->
										<button type="button" class="nl-btn nl-btn--primary"><?php p($l->t('Primary')); ?></button>
										<button type="button" class="nl-btn nl-btn--secondary"><?php p($l->t('Secondary')); ?></button>
										<button type="button" class="nl-btn nl-btn--tertiary"><?php p($l->t('Tertiary')); ?></button>
										<button type="button" class="nl-btn nl-btn--error"><?php p($l->t('Danger')); ?></button>
										<button type="button" class="nl-btn nl-btn--success"><?php p($l->t('Success')); ?></button>
									</div>
								</div>
							</div>
							<!-- Toasts, one of each type, above the dialog as Nextcloud
							     shows them. -->
							<div class="nl-mini__toasts" aria-hidden="true">
								<span class="nl-mini__toast nl-mini__toast--success"><span class="nl-mini__toast-text"></span></span>
								<span class="nl-mini__toast nl-mini__toast--error"><span class="nl-mini__toast-text"></span></span>
								<span class="nl-mini__toast nl-mini__toast--warning"><span class="nl-mini__toast-text"></span></span>
								<span class="nl-mini__toast nl-mini__toast--info"><span class="nl-mini__toast-text"></span></span>
							</div>
						</div>
					</div>

					<!-- Login-page preview -->
					<div class="nldesign-preview-stage" data-view="login" hidden>
						<div class="nl-login">
							<div class="nl-login__logo"></div>
							<div class="nl-login__card">
								<span class="nl-login__field"><span class="nl-login__placeholder"></span></span>
								<span class="nl-login__field"><span class="nl-login__placeholder"></span></span>
								<button type="button" class="nl-btn nl-btn--primary nl-login__submit"><?php p($l->t('Log in')); ?></button>
							</div>
							<div class="nl-login__slogan"><?php p($l->t('A safe home for all your data')); ?></div>
						</div>
					</div>
				</div>

				<!-- Token Editor Panel — mounted by admin.js -->
				<div id="nldesign-token-editor">
					<p class="settings-hint"><?php p($l->t('Loading token editor…')); ?></p>
				</div>
			</div>
			<!-- The ways in to Own tokens and Custom CSS, as TqComponents draws them. -->
			<aside class="thematiq-components-panel__aside" aria-label="<?php p($l->t('Also on this tab')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-components-own-tokens-title">
					<h2 id="thematiq-components-own-tokens-title" class="thematiq-panel__card-title"><?php p($l->t('Own tokens')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t("Tokens your organisation adds, such as a brand accent. Apps and custom CSS read them straight away.")); ?></p>
					<a href="#own-tokens" class="thematiq-bundle-panel__link"><?php p($l->t('Manage own tokens')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-components-css-title">
					<h2 id="thematiq-components-css-title" class="thematiq-panel__card-title"><?php p($l->t('Custom CSS')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Your own rules on top of the house style. The check refuses what breaks the house style.')); ?></p>
					<a href="#css" class="thematiq-bundle-panel__link"><?php p($l->t('Edit custom CSS')); ?></a>
				</section>
			</aside>
		</div>
	</section>

	<!-- Motion tokens (TqMotion), a panel of this page at #motion (design.md): js/admin-motion-panel.js
	     lends it the token editor of Components and tokens, which shows only its motion rows here, and plays
	     the preview with their values. -->
	<section class="thematiq-panel thematiq-motion-panel" data-thematiq-panel="motion" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card" aria-labelledby="thematiq-motion-preview-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-motion-preview-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Full view')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t("No component chosen: Nextcloud's base tokens, which apply everywhere.")); ?></span>
					</div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('When the system asks for reduced motion the preview motion stands still: every duration becomes 0 ms, in the app itself too.')); ?></p>
					<div class="thematiq-motion-panel__stage">
						<div class="thematiq-motion-panel__sample thematiq-motion-panel__dialog"><?php p($l->t('Dialog slides in')); ?></div>
						<div class="thematiq-motion-panel__sample thematiq-motion-panel__toast"><?php p($l->t('Notification: saved')); ?></div>
					</div>
					<div class="thematiq-css-panel__actions">
						<button type="button" class="thematiq-css-panel__save thematiq-motion-panel__play" data-thematiq-icon="play"><?php p($l->t('Play motion')); ?></button>
						<span class="thematiq-panel__fact-hint thematiq-motion-panel__readout" role="status" aria-live="polite"></span>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card" aria-labelledby="thematiq-motion-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-motion-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Motion')); ?></h2>
					</div>
					<p class="thematiq-fonts-panel__notice thematiq-motion-panel__notice"></p>
					<div class="thematiq-motion-panel__editor"></div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('A duration is a number with ms or s, up to 5 seconds. An easing is one of the five words or a custom curve with both x values between 0 and 1. Anything outside those rules the server does not save, and you see why.')); ?></p>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-motion-where-title">
					<h2 id="thematiq-motion-where-title" class="thematiq-panel__card-title"><?php p($l->t('Where motion lives')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Every transition of Nextcloud and the Conduction apps reads these three tokens: menus, dialogs, the sidebar, notifications and tabs.')); ?></p>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Motion tokens have a fixed type: the server checks every value before it saves anything.')); ?></p>
				</section>
			</aside>
		</div>
	</section>

	<!-- Custom CSS (TqOwnCss), a panel of this page at #css (design.md): admin-authored
	     rules, checked server-side and emitted after every other theming layer.
	     js/admin.js saves them; js/admin-custom-css-panel.js numbers the lines. -->
	<section class="thematiq-panel thematiq-css-panel" data-thematiq-panel="css" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card nldesign-custom-css" id="nldesign-custom-css" aria-labelledby="thematiq-css-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-css-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Custom CSS')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Free CSS for what the tokens cannot express. Use a token where you can, then your CSS follows the house style.')); ?></span>
					</div>
					<div class="thematiq-css-panel__check">
						<input type="checkbox" id="nldesign-custom-css-enabled" aria-describedby="thematiq-css-enabled-hint">
						<label for="nldesign-custom-css-enabled"><?php p($l->t('Enable custom CSS')); ?></label>
						<span id="thematiq-css-enabled-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Off: the CSS is not loaded.')); ?></span>
					</div>
					<div class="thematiq-css-panel__field">
						<label for="nldesign-custom-css-input" class="thematiq-css-panel__label"><?php p($l->t('Custom CSS')); ?></label>
						<div class="thematiq-css-panel__editor">
							<div class="thematiq-css-panel__gutter" aria-hidden="true"></div>
							<textarea id="nldesign-custom-css-input" rows="10" spellcheck="false" aria-describedby="thematiq-css-input-hint" placeholder=".app-content { padding: 8px; }"></textarea>
						</div>
						<span id="thematiq-css-input-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Comes after all other layers of thematiq, so it always wins.')); ?></span>
					</div>
					<div class="thematiq-css-panel__actions">
						<span id="nldesign-custom-css-feedback" class="thematiq-css-panel__feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="nldesign-custom-css-save" class="thematiq-css-panel__save"><?php p($l->t('Save custom CSS')); ?></button>
					</div>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-css-refuses-title">
					<h2 id="thematiq-css-refuses-title" class="thematiq-panel__card-title"><?php p($l->t('What the check refuses')); ?></h2>
					<div class="thematiq-css-panel__rules">
						<div><span>@import</span><strong><?php p($l->t('refused')); ?></strong></div>
						<div><span><?php p($l->t('url() to outside')); ?></span><strong><?php p($l->t('refused')); ?></strong></div>
						<div><span><?php p($l->t('scripts and HTML tags')); ?></span><strong><?php p($l->t('refused')); ?></strong></div>
						<div><span><?php p($l->t('background variables for dark')); ?></span><strong><?php p($l->t('refused')); ?></strong></div>
						<div><span><?php p($l->t('relative paths and data:')); ?></span><strong><?php p($l->t('allowed')); ?></strong></div>
					</div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('The check runs before saving. If something is refused, thematiq saves nothing and you see why.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-css-tokens-title">
					<h2 id="thematiq-css-tokens-title" class="thematiq-panel__card-title"><?php p($l->t('Using custom tokens')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('A custom token such as --nldesign-org-brand-accent can be read here directly with var(). So you change a colour in one place only.')); ?></p>
					<a href="#own-tokens" class="thematiq-bundle-panel__link"><?php p($l->t('Manage custom tokens')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-css-log-title">
					<h2 id="thematiq-css-log-title" class="thematiq-panel__card-title"><?php p($l->t('In the log')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Every save goes in the log, with who and when.')); ?></p>
					<a href="#log" class="thematiq-bundle-panel__link"><?php p($l->t('Open log')); ?></a>
				</section>
			</aside>
		</div>
	</section>

	<!-- Log (TqLog), a panel of this page at #log (design.md): who changed which theming
	     setting, from what, to what, and when; evidence for accessibility audits.
	     js/admin.js fills the table; js/admin-log-panel.js the counts. -->
	<section class="thematiq-panel thematiq-log-panel" id="thematiq-panel-log" data-thematiq-panel="log" aria-labelledby="thematiq-page-title" hidden>
		<section class="thematiq-card thematiq-panel__card nldesign-audit-log" id="nldesign-audit-log" aria-labelledby="thematiq-log-title">
			<div class="thematiq-css-panel__head">
				<h2 id="thematiq-log-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Changes')); ?></h2>
				<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Who changed what, from what to what, and when. Usable as evidence in an accessibility audit.')); ?></span>
			</div>
			<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('Changes')); ?>">
				<table class="nldesign-audit-table" data-column-controls id="nldesign-audit-table">
					<thead>
						<tr>
							<th scope="col"><?php p($l->t('Time')); ?></th>
							<th scope="col"><?php p($l->t('Who')); ?></th>
							<th scope="col"><?php p($l->t('Action')); ?></th>
							<th scope="col"><?php p($l->t('From')); ?></th>
							<th scope="col"><?php p($l->t('To')); ?></th>
							<th scope="col"><?php p($l->t('Changed')); ?></th>
							<th scope="col" data-column-controls="off"><?php p($l->t('Restore')); ?></th>
						</tr>
					</thead>
					<tbody id="nldesign-audit-table-body">
						<tr><td colspan="7" class="settings-hint"><?php p($l->t('Loading audit log…')); ?></td></tr>
					</tbody>
				</table>
			</div>
			<span class="thematiq-log-panel__count"></span>
			<button type="button" id="nldesign-audit-download-btn" hidden><?php p($l->t('Download full log')); ?></button>
		</section>
		<div class="thematiq-log-panel__cards">
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-log-restore-title">
				<h2 id="thematiq-log-restore-title" class="thematiq-panel__card-title"><?php p($l->t('Restore')); ?></h2>
				<p class="thematiq-panel__fact-hint"><?php p($l->t('Every change keeps the configuration that resulted from it, up to the last 50 changes or 20 MB. Restore first shows what changes before anything is written.')); ?></p>
				<div class="thematiq-css-panel__rules">
					<div><span><?php p($l->t('Saved versions')); ?></span><strong class="thematiq-log-panel__versions"></strong></div>
					<div><span><?php p($l->t('Space')); ?></span><strong class="thematiq-log-panel__space"></strong></div>
				</div>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-log-occ-title">
				<h2 id="thematiq-log-occ-title" class="thematiq-panel__card-title"><?php p($l->t('Also via occ')); ?></h2>
				<code class="thematiq-code-block">occ thematiq:config:versions</code>
				<code class="thematiq-code-block">occ thematiq:config:restore &lt;id&gt; --dry-run</code>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-log-kinds-title">
				<h2 id="thematiq-log-kinds-title" class="thematiq-panel__card-title"><?php p($l->t('What goes in the log')); ?></h2>
				<p class="thematiq-panel__fact-hint"><?php p($l->t('Token set switched, tokens changed or imported, custom token sets, theme per app, group theme, preview published, configuration imported, scheduled switches, custom tokens and deprecated tokens.')); ?></p>
			</section>
		</div>
	</section>

	<!-- Fonts (TqFonts), a panel of this page at #fonts (design.md): self-hosted
	     WOFF2 uploads and the approved library. js/admin.js uploads, lists and assigns. -->
	<section class="thematiq-panel thematiq-fonts-panel nldesign-custom-fonts" id="nldesign-custom-fonts" data-thematiq-panel="fonts" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
		<div class="thematiq-panel__main">
			<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-fonts-upload-title">
				<div class="thematiq-css-panel__head">
					<h2 id="thematiq-fonts-upload-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Upload font')); ?></h2>
					<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('A WOFF2 file for the headings or the body text. Thematiq hosts it itself: no requests go outside.')); ?></span>
				</div>
				<div class="thematiq-fonts-panel__notice nldesign-license-notice"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16"/></svg><span><?php p($l->t('Upload only fonts your organisation is licensed to host itself. Whoever uploads is responsible for the licence.')); ?></span></div>
				<div class="thematiq-admin-dialog__grid thematiq-fonts-panel__grid">
					<div class="thematiq-fonts-panel__field">
						<label for="nldesign-font-name"><?php p($l->t('Display name')); ?></label>
						<input type="text" id="nldesign-font-name" class="nldesign-font-name" placeholder="<?php p($l->t('for example Rijks Sans')); ?>" maxlength="64">
					</div>
					<div class="thematiq-fonts-panel__field">
						<label for="nldesign-font-role"><?php p($l->t('Role')); ?></label>
						<select id="nldesign-font-role" name="nldesign-font-role">
							<option value="heading"><?php p($l->t('Headings')); ?></option>
							<option value="body"><?php p($l->t('Body text')); ?></option>
						</select>
					</div>
				</div>
				<div class="thematiq-fonts-panel__field">
					<span class="thematiq-fonts-panel__label"><?php p($l->t('File')); ?></span>
					<div class="thematiq-admin-dialog__file-row">
						<input type="file" id="nldesign-font-input" accept=".woff2" aria-label="<?php p($l->t('Font file to upload (WOFF2)')); ?>" hidden>
						<button type="button" id="nldesign-font-upload-btn" class="thematiq-font-row__button"><?php p($l->t('Choose and upload font')); ?></button>
						<span class="thematiq-panel__fact-hint"><?php p($l->t('WOFF2 only, at most 2 MB')); ?></span>
					</div>
				</div>
				<div id="nldesign-font-upload-result" class="nldesign-import-result" role="status" aria-live="polite" style="display:none"></div>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="nldesign-font-library-heading">
				<div class="thematiq-css-panel__head">
					<h2 id="nldesign-font-library-heading" class="thematiq-panel__card-title"><?php p($l->t('Library of approved fonts')); ?></h2>
					<span class="thematiq-panel__fact-hint"><?php p($l->t('The fonts thematiq bundles, each with its licence. Pick one for the headings or the body text: no upload needed, the font goes into the token with its fallback chain.')); ?></span>
				</div>
				<div id="nldesign-font-library" class="thematiq-font-list" aria-labelledby="nldesign-font-library-heading">
					<p class="settings-hint"><?php p($l->t('Loading font library…')); ?></p>
				</div>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-fonts-uploaded-title">
				<div class="thematiq-css-panel__head">
					<h2 id="thematiq-fonts-uploaded-title" class="thematiq-panel__card-title"><?php p($l->t('Uploaded fonts')); ?></h2>
					<span class="thematiq-panel__fact-hint"><?php p($l->t('At most 20. After an upload, reload the page to see the font.')); ?></span>
				</div>
				<div id="nldesign-font-list" class="thematiq-font-list" aria-labelledby="thematiq-fonts-uploaded-title">
					<p class="settings-hint"><?php p($l->t('Loading fonts…')); ?></p>
				</div>
			</section>
		</div>
		<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-fonts-now-title">
				<h2 id="thematiq-fonts-now-title" class="thematiq-panel__card-title"><?php p($l->t('Now in use')); ?></h2>
				<div class="thematiq-fonts-panel__now"></div>
				<p class="thematiq-panel__fact-hint"><?php p($l->t('Without an upload the font follows the active token set.')); ?></p>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-fonts-rules-title">
				<h2 id="thematiq-fonts-rules-title" class="thematiq-panel__card-title"><?php p($l->t('Rules')); ?></h2>
				<div class="thematiq-css-panel__rules">
					<div><span><?php p($l->t('Format')); ?></span><strong>WOFF2</strong></div>
					<div><span><?php p($l->t('Per file')); ?></span><strong><?php p($l->t('at most 2 MB')); ?></strong></div>
					<div><span><?php p($l->t('Number')); ?></span><strong><?php p($l->t('at most 20')); ?></strong></div>
					<div><span><?php p($l->t('Roles')); ?></span><strong><?php p($l->t('headings, body text')); ?></strong></div>
					<div><span><?php p($l->t('External requests')); ?></span><strong><?php p($l->t('none')); ?></strong></div>
				</div>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-fonts-set-title">
				<h2 id="thematiq-fonts-set-title" class="thematiq-panel__card-title"><?php p($l->t('Fonts in the token set')); ?></h2>
				<p class="thematiq-panel__fact-hint"><?php p($l->t('A token set can ask for a font that still needs uploading or a licence confirmation. That is then shown with the token set.')); ?></p>
			</section>
			<div data-thematiq-slot="nldesign-marianne-gate"></div>
		</aside>
		</div>
	</section>

	<!-- Contrast report (TqContrastReport), a panel of this page at #contrast (design.md):
	     the colour contrast of the active theme's tokens, as evidence for an accessibility
	     statement. js/admin-contrast-panel.js reads the report; js/admin.js downloads it. -->
	<section class="thematiq-panel thematiq-contrast-panel nldesign-compliance-report" id="nldesign-compliance-report" data-thematiq-panel="contrast" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-contrast-panel__tiles"></div>
		<section class="thematiq-card thematiq-panel__card thematiq-contrast-panel__card" aria-labelledby="thematiq-contrast-title">
			<div class="thematiq-css-panel__head">
				<h2 id="thematiq-contrast-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Colour pairs of the active token set')); ?></h2>
				<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Text must reach at least 4.5:1, parts such as borders and icons at least 3:1 (WCAG 2.1 AA, 1.4.3 and 1.4.11).')); ?></span>
			</div>
			<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('Colour pairs of the active token set')); ?>">
				<table data-column-controls class="nldesign-audit-table thematiq-contrast-panel__table">
					<thead>
						<tr>
							<th scope="col"><?php p($l->t('Foreground')); ?></th>
							<th scope="col"><?php p($l->t('Background')); ?></th>
							<th scope="col"><?php p($l->t('Example')); ?></th>
							<th scope="col"><?php p($l->t('Ratio')); ?></th>
							<th scope="col"><?php p($l->t('Standard')); ?></th>
							<th scope="col"><?php p($l->t('Verdict')); ?></th>
						</tr>
					</thead>
					<tbody class="thematiq-contrast-panel__rows">
						<tr><td colspan="6" class="settings-hint"><?php p($l->t('Loading the report…')); ?></td></tr>
					</tbody>
				</table>
			</div>
			<a id="nldesign-compliance-report-json" download hidden><?php p($l->t('Download as JSON')); ?></a>
			<a id="nldesign-compliance-report-markdown" download hidden><?php p($l->t('Download as Markdown')); ?></a>
		</section>
		<div class="thematiq-log-panel__cards">
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-contrast-covers-title">
				<h2 id="thematiq-contrast-covers-title" class="thematiq-panel__card-title"><?php p($l->t('What the report covers')); ?></h2>
				<p class="thematiq-panel__fact-hint"><?php p($l->t("Only the colour contrast of the theme's tokens. It is not a full WCAG audit: font size, focus, keyboard and app content fall outside it.")); ?></p>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-contrast-about-title">
				<h2 id="thematiq-contrast-about-title" class="thematiq-panel__card-title"><?php p($l->t('About this report')); ?></h2>
				<div class="thematiq-css-panel__rules thematiq-contrast-panel__about"></div>
			</section>
			<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-contrast-occ-title">
				<h2 id="thematiq-contrast-occ-title" class="thematiq-panel__card-title"><?php p($l->t('Also via occ')); ?></h2>
				<code class="thematiq-code-block">occ thematiq:compliance-report</code>
				<p class="thematiq-panel__fact-hint"><?php p($l->t('Gives the same report, for example for an accessibility statement you update with every release.')); ?></p>
			</section>
		</div>
	</section>

	<!-- Configuration bundle (TqBundle), a panel of this page at #bundle (design.md): the
	     complete configuration as one JSON file, for DTAP promotion, and theme as code
	     (openspec/specs/config-portability, openspec/specs/theme-as-code). js/admin.js
	     downloads and uploads; js/admin-bundle-panel.js lists what is in it. -->
	<section class="thematiq-panel thematiq-bundle-panel nldesign-config-bundle" id="nldesign-config-bundle" data-thematiq-panel="bundle" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-bundle-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-bundle-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Configuration bundle')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('For DTAP: the same house style on every environment')); ?></span>
					</div>
					<p class="thematiq-bundle-panel__text"><?php p($l->t('Download or upload the complete thematiq configuration as a JSON file. That is how you carry the same house style from development to test, acceptance and production. This differs from downloading only the token overrides.')); ?></p>
					<div class="thematiq-bundle-panel__contents">
						<h3 class="thematiq-bundle-panel__subtitle"><?php p($l->t('What is in it')); ?></h3>
						<div class="thematiq-css-panel__rules thematiq-bundle-panel__rows"></div>
					</div>
					<button type="button" id="nldesign-config-bundle-download-btn" hidden><?php p($l->t('Download configuration')); ?></button>
					<input type="file" id="nldesign-config-bundle-input" accept=".json" aria-label="<?php p($l->t('Configuration bundle file to upload (JSON)')); ?>" hidden>
					<button type="button" id="nldesign-config-bundle-upload-btn" hidden><?php p($l->t('Upload configuration')); ?></button>
					<div id="nldesign-config-bundle-result" class="nldesign-import-result" role="status" aria-live="polite" style="display:none"></div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-bundle-code-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-bundle-code-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Theme as code')); ?></h2>
						<span class="thematiq-panel__fact-hint"><?php p($l->t('Set thematiq.config_source in config.php and the house style of this environment comes from the deployment configuration.')); ?></span>
					</div>
					<!-- Filled by js/admin-config-source.js when thematiq.config_source is set
					     (openspec/specs/theme-as-code/spec.md). -->
					<div id="nldesign-config-source" class="nldesign-config-source" role="status" aria-live="polite" hidden></div>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-bundle-occ-title">
					<h2 id="thematiq-bundle-occ-title" class="thematiq-panel__card-title"><?php p($l->t('Also via occ')); ?></h2>
					<code class="thematiq-code-block">occ thematiq:config:export &lt;file&gt;</code>
					<code class="thematiq-code-block">occ thematiq:config:import &lt;file&gt;</code>
					<code class="thematiq-code-block">occ thematiq:config:apply</code>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Handy in a deployment script. An import checks everything first and then applies everything at once, or nothing.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-bundle-log-title">
					<h2 id="thematiq-bundle-log-title" class="thematiq-panel__card-title"><?php p($l->t('In the log')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('An import or applied package appears in the log as Configuration imported, with the revision.')); ?></p>
					<a href="#log" class="thematiq-bundle-panel__link"><?php p($l->t('Open log')); ?></a>
				</section>
			</aside>
		</div>
	</section>

	<!-- AI assistant (TqAiAssistant), a panel of this page at #assistant (design.md): the
	     approved mark (openspec/specs/assistant-approved-mark/spec.md). Filled and saved by
	     js/admin-assistant-mark.js; js/admin-assistant-panel.js shows it in a sample panel. -->
	<section class="thematiq-panel thematiq-assistant-panel nldesign-assistant-mark" id="nldesign-assistant-mark" data-thematiq-panel="assistant" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-assistant-title">
					<h2 id="thematiq-assistant-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('AI assistant')); ?></h2>
					<p class="thematiq-bundle-panel__text"><?php p($l->t('Show users which AI assistant your organisation has approved. The mark sits at the bottom of the assistant panel in Conduction apps. The mark informs honest users. It is not a security measure.')); ?></p>
					<div class="thematiq-css-panel__check">
						<input type="checkbox" id="nldesign-assistant-mark-enabled">
						<label for="nldesign-assistant-mark-enabled"><?php p($l->t('Show the approval mark')); ?></label>
					</div>
					<div class="thematiq-fonts-panel__field">
						<label for="nldesign-assistant-mark-organisation"><?php p($l->t('Name of the organisation')); ?></label>
						<input type="text" id="nldesign-assistant-mark-organisation" maxlength="120" aria-describedby="thematiq-assistant-org-hint">
						<span id="thematiq-assistant-org-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Leave empty: the name from the email footer.')); ?></span>
					</div>
					<div class="thematiq-fonts-panel__field">
						<label for="nldesign-assistant-mark-logo"><?php p($l->t('Address of the logo')); ?></label>
						<input type="text" id="nldesign-assistant-mark-logo" maxlength="500" aria-describedby="thematiq-assistant-logo-hint">
						<span id="thematiq-assistant-logo-hint" class="thematiq-panel__fact-hint"><?php p($l->t('An https address or a path on this server. Leave empty: the logo of the active house style.')); ?></span>
					</div>
					<div class="thematiq-assistant-panel__preview">
						<span class="thematiq-panel__fact-hint"><?php p($l->t('Preview')); ?></span>
						<div class="nldesign-assistant-mark-preview" id="nldesign-assistant-mark-preview" aria-live="polite"></div>
					</div>
					<div class="thematiq-css-panel__actions">
						<span id="nldesign-assistant-mark-feedback" class="thematiq-css-panel__feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="nldesign-assistant-mark-save" class="thematiq-css-panel__save"><?php p($l->t('Save AI assistant settings')); ?></button>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" id="thematiq-header-search" aria-labelledby="thematiq-header-search-title">
					<h2 id="thematiq-header-search-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Search and Ask AI')); ?></h2>
					<div class="thematiq-css-panel__check">
						<input type="checkbox" id="thematiq-header-search-enabled">
						<label for="thematiq-header-search-enabled"><?php p($l->t('Use the search panel in the top bar')); ?></label>
					</div>
					<div class="thematiq-css-panel__check">
						<input type="checkbox" id="thematiq-header-search-ask" aria-describedby="thematiq-header-search-ask-hint">
						<label for="thematiq-header-search-ask"><?php p($l->t('Offer Ask AI')); ?></label>
					</div>
					<p id="thematiq-header-search-ask-hint" class="thematiq-panel__fact-hint" aria-live="polite"></p>
					<div class="thematiq-fonts-panel__field">
						<label for="thematiq-header-search-suggestions-en"><?php p($l->t('Suggested questions in English, one per line')); ?></label>
						<textarea id="thematiq-header-search-suggestions-en" rows="4" maxlength="1200"></textarea>
					</div>
					<div class="thematiq-fonts-panel__field">
						<label for="thematiq-header-search-suggestions-nl"><?php p($l->t('Suggested questions in Dutch, one per line')); ?></label>
						<textarea id="thematiq-header-search-suggestions-nl" rows="4" maxlength="1200"></textarea>
						<span class="thematiq-panel__fact-hint"><?php p($l->t('Leave a language empty to show the default questions.')); ?></span>
					</div>
					<p id="thematiq-header-search-provider" class="thematiq-panel__fact-hint"></p>
					<p id="thematiq-header-search-ratings" class="thematiq-panel__fact-hint"></p>
					<div class="thematiq-css-panel__actions">
						<span id="thematiq-header-search-feedback" class="thematiq-css-panel__feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="thematiq-header-search-save" class="thematiq-css-panel__save"><?php p($l->t('Save search settings')); ?></button>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-assistant-sample-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-assistant-sample-title" class="thematiq-panel__card-title thematiq-assistant-panel__sample-heading"><?php p($l->t('How an employee sees it')); ?></h2>
						<span class="thematiq-panel__fact-hint"><?php p($l->t('The assistant panel of a Conduction app, with the mark at the bottom.')); ?></span>
					</div>
					<div class="thematiq-assistant-panel__sample-row">
						<div class="thematiq-assistant-panel__sample" role="img" aria-label="<?php p($l->t('Preview of the assistant panel')); ?>">
							<div class="thematiq-assistant-panel__sample-head">
								<svg class="thematiq-assistant-panel__sample-mark" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L11.5 9.5L17 12L11.5 14.5L9 20L6.5 14.5L1 12L6.5 9.5L9 4M9 8.83L8 11L5.83 12L8 13L9 15.17L10 13L12.17 12L10 11L9 8.83M19 9L17.74 6.26L15 5L17.74 3.75L19 1L20.25 3.75L23 5L20.25 6.26L19 9M19 23L17.74 20.26L15 19L17.74 17.75L19 15L20.25 17.75L23 19L20.25 20.26L19 23Z" /></svg>
								<span class="thematiq-assistant-panel__sample-title"><?php p($l->t('Assistant')); ?></span>
								<svg class="thematiq-assistant-panel__sample-close" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" /></svg>
							</div>
							<div class="thematiq-assistant-panel__sample-chat">
								<div class="thematiq-assistant-panel__bubble thematiq-assistant-panel__bubble--user"><span><?php p($l->t('You')); ?></span><?php p($l->t('Summarise the advice on the lighting of the cycle path.')); ?></div>
								<div class="thematiq-assistant-panel__bubble"><span><?php p($l->t('Assistant')); ?></span><?php p($l->t('The advice recommends 42 energy-saving street lights along the whole cycle path. The work takes about six weeks.')); ?></div>
							</div>
							<div class="thematiq-assistant-panel__sample-ask"><?php p($l->t('Ask a question')); ?></div>
							<div class="thematiq-assistant-panel__sample-foot"></div>
						</div>
						<div class="thematiq-assistant-panel__sample-text">
							<p><?php p($l->t('The mark sits in the footer of the assistant panel, in every Conduction app. With the logo and the name an employee knows which assistant the organisation has approved.')); ?></p>
							<p><?php p($l->t('If the mark is off, or thematiq is not installed, nothing is shown there.')); ?></p>
						</div>
					</div>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-assistant-rules-title">
					<h2 id="thematiq-assistant-rules-title" class="thematiq-panel__card-title"><?php p($l->t('Defaults and rules')); ?></h2>
					<div class="thematiq-css-panel__rules">
						<div><span><?php p($l->t('Default')); ?></span><strong><?php p($l->t('off')); ?></strong></div>
						<div><span><?php p($l->t('Name empty')); ?></span><strong><?php p($l->t('name from the email footer')); ?></strong></div>
						<div><span><?php p($l->t('Logo empty')); ?></span><strong><?php p($l->t('logo of the house style')); ?></strong></div>
						<div><span><?php p($l->t('Logo address')); ?></span><strong><?php p($l->t('https or path on this server')); ?></strong></div>
						<div><span><?php p($l->t('Turn on without name')); ?></span><strong><?php p($l->t('not possible')); ?></strong></div>
					</div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Without a name of your own and without a name in the email footer, the mark stays off. You then see why.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-assistant-bundle-title">
					<h2 id="thematiq-assistant-bundle-title" class="thematiq-panel__card-title"><?php p($l->t('In the configuration bundle')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('On or off, the name and the logo travel in the configuration bundle, under assistantMark. So the mark is the same in test and production.')); ?></p>
					<a href="#bundle" class="thematiq-bundle-panel__link"><?php p($l->t('Go to the configuration bundle')); ?></a>
				</section>
			</aside>
		</div>
	</section>
	<!-- Scheduled switches (TqSwitches), a panel of this page at #switches (design.md): a token set
	     for a period (openspec/specs/scheduled-switch). admin.js plans, lists and cancels;
	     js/admin-switches-panel.js writes the counts and the background-job mode. -->
	<section class="thematiq-panel thematiq-switches-panel" id="nldesign-scheduled-switches" data-thematiq-panel="switches" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-switches-new-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-switches-new-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('New switch')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('For a campaign, elections or a public holiday. With an end time the previous token set comes back by itself.')); ?></span>
					</div>
					<form id="nldesign-scheduled-form" class="thematiq-switches-panel__form">
						<div class="thematiq-switches-panel__fields">
							<div class="thematiq-fonts-panel__field">
								<label for="nldesign-scheduled-set"><?php p($l->t('Token set')); ?></label>
								<select id="nldesign-scheduled-set" name="tokenSet">
									<?php foreach ($_['tokenSets'] as $tokenSet): ?>
										<option value="<?php p($tokenSet['id']); ?>"><?php p($tokenSet['name']); ?></option>
									<?php endforeach; ?>
								</select>
							</div>
							<div class="thematiq-fonts-panel__field">
								<label for="nldesign-scheduled-start"><?php p($l->t('Start')); ?></label>
								<input type="datetime-local" id="nldesign-scheduled-start" name="startAt">
							</div>
							<div class="thematiq-fonts-panel__field">
								<label for="nldesign-scheduled-end"><?php p($l->t('End')); ?> <span class="thematiq-switches-panel__optional"><?php p($l->t('(optional)')); ?></span></label>
								<input type="datetime-local" id="nldesign-scheduled-end" name="endAt" aria-describedby="thematiq-switches-end-hint">
								<span id="thematiq-switches-end-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Leave empty: the switch stays until you reset it yourself.')); ?></span>
							</div>
						</div>
						<p class="thematiq-panel__fact-hint" id="nldesign-scheduled-zone"></p>
						<!-- No option: a switch applies the set as the apply dialog does, the
						     Nextcloud logo and colours included. -->
						<p class="thematiq-switches-panel__applies" id="nldesign-scheduled-applies">
							<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
							<span><?php p($l->t('The switch sets the token set as you would by hand, with the matching Nextcloud logo and colours. At the end the token set, logo and colours from before the switch come back.')); ?></span>
						</p>
						<div class="thematiq-css-panel__actions">
							<span class="thematiq-preview__spacer"></span>
							<button type="submit" class="thematiq-css-panel__save" id="nldesign-scheduled-submit" data-thematiq-icon="calendar-clock"><?php p($l->t('Schedule')); ?></button>
						</div>
					</form>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-switches-list-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-switches-list-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Switches')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead thematiq-switches-panel__summary"></span>
					</div>
					<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('Switches')); ?>">
						<table data-column-controls class="nldesign-audit-table thematiq-switches-panel__table">
							<thead>
								<tr>
									<th scope="col"><?php p($l->t('Token set')); ?></th>
									<th scope="col"><?php p($l->t('From')); ?></th>
									<th scope="col"><?php p($l->t('Until')); ?></th>
									<th scope="col"><?php p($l->t('Status')); ?></th>
									<th scope="col"><span class="hidden-visually"><?php p($l->t('Actions')); ?></span></th>
								</tr>
							</thead>
							<tbody id="nldesign-scheduled-list"></tbody>
						</table>
					</div>
				</section>
			</div>
			<aside class="thematiq-panel__aside thematiq-switches-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-switches-jobs-title">
					<h2 id="thematiq-switches-jobs-title" class="thematiq-panel__card-title"><?php p($l->t('Background jobs')); ?></h2>
					<div class="thematiq-switches-panel__jobs">
						<span class="thematiq-contrast-panel__pill thematiq-switches-panel__mode"></span>
						<span class="thematiq-switches-panel__last-run" id="nldesign-scheduled-last-run"></span>
					</div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('If background jobs run in AJAX mode, a switch may start later. Then choose Cron under Basic settings, Background jobs.')); ?></p>
					<p class="thematiq-fonts-panel__notice" id="nldesign-scheduled-cron-warning" role="status" hidden><?php p($l->t('Background jobs run in AJAX mode, so a planned switch may start late. Choose Cron under Administration settings, Basic settings, Background jobs.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-switches-active-title">
					<h2 id="thematiq-switches-active-title" class="thematiq-panel__card-title"><?php p($l->t('Now active')); ?></h2>
					<span class="thematiq-switches-panel__active"></span>
					<p class="thematiq-panel__fact-hint" id="nldesign-scheduled-status" aria-live="polite"></p>
					<!-- js/admin-switches-panel.js keeps it on the set active now. -->
					<a href="#set/<?php p(rawurlencode((string)$_['currentTokenSet'])); ?>" class="thematiq-bundle-panel__link thematiq-switches-panel__to-active"><?php p($l->t('To the active token set')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-switches-log-title">
					<h2 id="thematiq-switches-log-title" class="thematiq-panel__card-title"><?php p($l->t('In the log')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Every switch that starts, ends or fails goes in the log as "Scheduled switch applied", with the system user as who.')); ?></p>
					<a href="#log" class="thematiq-bundle-panel__link"><?php p($l->t('Open log')); ?></a>
				</section>
			</aside>
		</div>
	</section>
	<!-- Theme gallery and updates (TqGallery), a panel of this page at #gallery (design.md): an
	     opt-in index of house styles others built (openspec/specs/theme-gallery/spec.md) and the
	     opt-in daily check for upstream token updates (openspec/specs/upstream-freshness/spec.md).
	     Both are off by default; admin.js fills them, js/admin-gallery-panel.js the header line. -->
	<section class="thematiq-panel thematiq-gallery-panel" data-thematiq-panel="gallery" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card nldesign-gallery" id="nldesign-gallery" aria-labelledby="thematiq-gallery-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-gallery-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Theme gallery')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Install a house style another organisation made. Every package has an open licence and a fixed checksum.')); ?></span>
					</div>
					<div class="thematiq-css-panel__check">
						<input type="checkbox" id="nldesign-gallery-toggle" aria-describedby="nldesign-gallery-toggle-hint">
						<label for="nldesign-gallery-toggle"><?php p($l->t('Show the theme gallery')); ?></label>
						<span id="nldesign-gallery-toggle-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Reads the gallery index while you have this page open. Off by default.')); ?></span>
					</div>
					<p class="thematiq-panel__fact-hint" id="nldesign-gallery-status" role="status" aria-live="polite"></p>
					<ul class="nldesign-gallery-list" id="nldesign-gallery-list" aria-label="<?php p($l->t('Theme gallery')); ?>"></ul>
					<p class="thematiq-panel__fact-hint"><?php p($l->t("An installation adds the package as a custom token set. Thematiq checks the file's checksum before it writes anything; the active token set does not change.")); ?></p>
				</section>
				<!-- No apply control: the freshness check only informs; the update path remains the reviewed sync release. -->
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card nldesign-upstream-freshness" id="nldesign-upstream-freshness" aria-labelledby="thematiq-upstream-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-upstream-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Updates from the source')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Check once a day whether the NL Design System themes have new tokens.')); ?></span>
					</div>
					<div class="thematiq-css-panel__check">
						<input type="checkbox" id="nldesign-upstream-freshness-toggle" aria-describedby="thematiq-upstream-hint">
						<label for="nldesign-upstream-freshness-toggle"><?php p($l->t('Check daily for new tokens (via api.github.com)')); ?></label>
						<span id="thematiq-upstream-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Off by default. It never applies anything: you review and apply updates yourself.')); ?></span>
					</div>
					<p class="thematiq-panel__fact-hint" id="nldesign-upstream-freshness-lastchecked"></p>
					<div id="nldesign-upstream-freshness-notices" class="nldesign-upstream-freshness-notices" role="group" aria-label="<?php p($l->t('Updates from the source')); ?>"></div>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-gallery-outside-title">
					<h2 id="thematiq-gallery-outside-title" class="thematiq-panel__card-title"><?php p($l->t('What goes outside')); ?></h2>
					<div class="thematiq-css-panel__rules">
						<div><span><?php p($l->t('Gallery')); ?></span><strong>raw.githubusercontent.com</strong></div>
						<div><span><?php p($l->t('When')); ?></span><strong><?php p($l->t('only with this page open')); ?></strong></div>
						<div><span><?php p($l->t('Updates')); ?></span><strong>api.github.com</strong></div>
						<div><span><?php p($l->t('When')); ?></span><strong><?php p($l->t('once a day')); ?></strong></div>
					</div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Both are off by default.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-gallery-share-title">
					<h2 id="thematiq-gallery-share-title" class="thematiq-panel__card-title"><?php p($l->t('Share a house style yourself')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('An organisation adds its house style to the gallery with a pull request on the thematiq repository: name, organisation, licence, file, checksum and four colours.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-gallery-after-title">
					<h2 id="thematiq-gallery-after-title" class="thematiq-panel__card-title"><?php p($l->t('After an installation')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('The package is listed under your custom token sets. Choose it as the active token set or schedule a switch to it.')); ?></p>
					<a href="#own-sets" class="thematiq-bundle-panel__link"><?php p($l->t('Own token sets')); ?></a>
				</section>
			</aside>
		</div>
	</section>
	<!-- Own token sets (TqOwnSets), a panel of this page at #own-sets (design.md): a house style
	     of your own, uploaded as a file or made from colours (openspec/specs/custom-token-sets,
	     openspec/specs/simple-brand-form). admin.js uploads, creates, lists and deletes;
	     js/admin-own-sets-panel.js writes the counts, the use and the contrast warnings. -->
	<section class="thematiq-panel thematiq-own-sets-panel" id="nldesign-custom-token-sets" data-thematiq-panel="own-sets" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-own-sets-create-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-own-sets-create-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Create your own house style')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Two ways: upload a file, or start from your colours. Both appear in the list below and in the dropdown of the active token set.')); ?></span>
					</div>
					<div>
						<!-- One form on screen at a time; admin.js switches the panels. -->
						<div class="nldesign-create-tabs" role="tablist" aria-label="<?php p($l->t('Add a custom token set')); ?>">
							<button type="button" class="nldesign-create-tab active" role="tab" id="nldesign-create-tab-upload" data-thematiq-icon="upload" aria-selected="true" aria-controls="nldesign-create-panel-upload"><?php p($l->t('Upload file')); ?></button>
							<button type="button" class="nldesign-create-tab" role="tab" id="nldesign-create-tab-colours" data-thematiq-icon="palette" aria-selected="false" aria-controls="nldesign-brand-form" tabindex="-1"><?php p($l->t('Start from your colours')); ?></button>
						</div>
						<div class="nldesign-create-panels">
						<div class="nldesign-create-panel" id="nldesign-create-panel-upload" role="tabpanel"
							 aria-labelledby="nldesign-create-tab-upload">
							<p class="settings-hint">
								<?php p($l->t('An NL Design CSS file with --nldesign-* variables, a JSON file in the W3C Design Tokens format, a file from Figma, or the OpenProject plugin set file.')); ?>
							</p>
							<!-- TqUploadSet: the Figma note as an info note, then the name and
							     the upload button on one row. -->
							<p class="thematiq-switches-panel__applies nldesign-upload-figma-hint" id="nldesign-upload-figma-hint">
								<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
								<span><?php p($l->t('From Figma: a Tokens Studio file with $themes or $metadata becomes a custom token set. Thematiq merges the sets in the theme order and reads both value and $value. What it leaves out is named in the message after the upload: a disabled set, a reference cycle or a sum. A file with a light and a dark theme is one house style, not two brands.')); ?></span>
							</p>
							<div class="nldesign-upload-row">
								<div class="nldesign-field">
									<label for="nldesign-upload-name"><?php p($l->t('Token set name')); ?></label>
									<input type="text" id="nldesign-upload-name" class="nldesign-upload-name"
										   placeholder="<?php p($l->t('e.g. Gemeente Voorbeeld')); ?>"
										   maxlength="64">
								</div>
								<div class="nldesign-form-actions">
									<button type="button" id="nldesign-upload-btn" data-thematiq-icon="file-upload" class="button primary">
										<?php p($l->t('Choose and upload file')); ?>
									</button>
								</div>
							</div>
							<!-- Named, even though it is hidden. The visible <button> below is
							     the trigger; this input only ever opens the file dialog via
							     .click(). A `display:none` control is out of the
							     accessibility tree WHILE hidden — but unlike an
							     `aria-hidden` one it can be exposed again by a single style
							     change from script or a user stylesheet, and at that moment
							     an unnamed file input is a real WCAG 4.1.2 failure. The name
							     costs nothing while hidden and is correct the instant it is
							     not. (ConductionNL/.github#273 declines to exempt this shape
							     for exactly that reason.) -->
							<input type="file" id="nldesign-upload-input" accept=".css,.json,.tokens.json"
								   aria-label="<?php p($l->t('Token set file to upload (NL Design CSS or W3C Design Tokens JSON)')); ?>"
								   style="display:none">
							<!-- A theme mostly arrives as text in a clipboard, not as a file
							     (nlds-theme-converter, openspec/changes/nlds-theme-converter).
							     The server converts it exactly as it converts an uploaded
							     file; admin.js sends it as `content`. -->
							<div class="nldesign-field nldesign-paste-field">
								<label for="nldesign-upload-content"><?php p($l->t('Or paste the contents of a theme file')); ?></label>
								<textarea id="nldesign-upload-content" rows="8" spellcheck="false"
										  aria-describedby="nldesign-upload-content-hint"
										  placeholder=".gemeente-theme { --gemeente-color-primary: #154273; }"></textarea>
								<p class="settings-hint" id="nldesign-upload-content-hint">
									<?php p($l->t('A design-tokens.css, a W3C Design Tokens JSON or a Style Dictionary tokens.json. You see what was used and what was left out.')); ?>
								</p>
							</div>
							<div class="nldesign-form-actions">
								<button type="button" id="nldesign-convert-btn" class="button">
									<?php p($l->t('Convert')); ?>
								</button>
							</div>
							<div id="nldesign-upload-result" class="nldesign-import-result" role="status" aria-live="polite" style="display:none"></div>
						</div>
						<!-- The simple brand form (openspec/specs/simple-brand-form/spec.md): a complete set from two colours and a logo. -->
						<div class="nldesign-create-panel nldesign-brand-form" id="nldesign-brand-form" role="tabpanel"
							 aria-labelledby="nldesign-create-tab-colours" hidden>
							<p class="settings-hint">
								<?php p($l->t('Give a name, your primary colour and your background colour. Thematiq makes a complete token set from that. You can refine it later under Components and tokens.')); ?>
							</p>
							<div class="nldesign-fields">
								<div class="nldesign-field">
									<label for="nldesign-brand-name"><?php p($l->t('Token set name')); ?></label>
									<input type="text" id="nldesign-brand-name" maxlength="64"
										   placeholder="<?php p($l->t('e.g. Gemeente Voorbeeld')); ?>">
								</div>
								<div class="nldesign-field">
									<label for="nldesign-brand-primary"><?php p($l->t('Primary colour')); ?></label>
									<input type="color" id="nldesign-brand-primary" class="nldesign-brand-colour" value="#154273">
								</div>
								<div class="nldesign-field">
									<label for="nldesign-brand-background"><?php p($l->t('Background colour')); ?></label>
									<input type="color" id="nldesign-brand-background" class="nldesign-brand-colour" value="#ffffff">
								</div>
								<!-- The main button's own colour (openspec/specs/simple-brand-form). Off by
								     default: without it the main button wears the primary, as every set did. -->
								<div class="nldesign-field">
									<input type="checkbox" id="nldesign-brand-action-enabled" class="checkbox">
									<label for="nldesign-brand-action-enabled"><?php p($l->t('Main button colour')); ?> <span class="thematiq-switches-panel__optional"><?php p($l->t('(optional)')); ?></span></label>
									<input type="color" id="nldesign-brand-action" class="nldesign-brand-colour" value="#1f883d" disabled
										   aria-label="<?php p($l->t('Main button colour')); ?>" aria-describedby="thematiq-own-sets-action-hint">
									<span id="thematiq-own-sets-action-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Off: the main button takes the primary colour. On: it takes the colour you choose here.')); ?></span>
								</div>
								<div class="nldesign-field">
									<!-- No `for`: a label for the button would replace its name with
									     "Logo (optional)", so "Choose logo" would not be in it (WCAG
									     2.5.3). The button names itself from both instead. -->
									<label id="nldesign-brand-logo-label"><?php p($l->t('Logo')); ?> <span class="thematiq-switches-panel__optional"><?php p($l->t('(optional)')); ?></span></label>
									<!-- Nextcloud's own button instead of the browser's file control,
									     which draws in the browser's language and style. The input is
									     named for the same reason as the upload's above. -->
									<div class="nldesign-file-pick">
										<input type="file" id="nldesign-brand-logo" accept=".svg,.png,.jpg,.gif,.webp" hidden
											   aria-label="<?php p($l->t('Logo file (SVG, PNG, JPG, GIF or WebP)')); ?>">
										<button type="button" class="button" id="nldesign-brand-logo-btn"
												aria-labelledby="nldesign-brand-logo-label nldesign-brand-logo-btn"><?php p($l->t('Choose logo')); ?></button>
										<span class="nldesign-file-pick__name" id="nldesign-brand-logo-name"><?php p($l->t('No file chosen')); ?></span>
									</div>
								</div>
							</div>
							<div class="thematiq-own-sets-panel__preview">
								<div class="nldesign-brand-preview" id="nldesign-brand-preview" aria-hidden="true">
									<span class="nldesign-brand-sample" id="nldesign-brand-sample"><?php p($l->t('Primary button')); ?></span>
									<span class="nldesign-brand-sample" id="nldesign-brand-sample-hover"><?php p($l->t('On hover')); ?></span>
								</div>
								<div class="nldesign-brand-contrast" id="nldesign-brand-contrast" role="status" aria-live="polite"></div>
							</div>
							<div class="nldesign-form-actions thematiq-own-sets-panel__actions">
								<button type="button" id="nldesign-brand-save" class="thematiq-css-panel__save">
									<?php p($l->t('Create house style')); ?>
								</button>
							</div>
							<div id="nldesign-brand-result" class="nldesign-import-result" role="status" aria-live="polite" style="display:none"></div>
						</div>
						</div>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-own-sets-list-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-own-sets-list-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Your own token sets')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead thematiq-own-sets-panel__count"></span>
					</div>
					<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('Your own token sets')); ?>">
						<table data-column-controls class="nldesign-audit-table thematiq-own-sets-panel__table">
							<thead>
								<tr>
									<th scope="col"><?php p($l->t('Token set')); ?></th>
									<th scope="col"><?php p($l->t('Made from')); ?></th>
									<th scope="col"><?php p($l->t('Contrast')); ?></th>
									<th scope="col"><?php p($l->t('Used')); ?></th>
									<th scope="col"><span class="hidden-visually"><?php p($l->t('Actions')); ?></span></th>
								</tr>
							</thead>
							<tbody id="nldesign-custom-set-list" class="nldesign-custom-set-list">
								<tr><td colspan="5" class="settings-hint"><?php p($l->t('Loading custom token sets…')); ?></td></tr>
							</tbody>
						</table>
					</div>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-own-sets-upload-title">
					<h2 id="thematiq-own-sets-upload-title" class="thematiq-panel__card-title"><?php p($l->t('Upload file')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('An NL Design CSS file with --nldesign-* variables, a JSON file in the W3C Design Tokens format, or a Tokens Studio file from Figma. Thematiq checks colour spaces, references and missing tokens and reports what it could not read.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-own-sets-panel__warnings" aria-labelledby="thematiq-own-sets-warning-title" hidden>
					<h2 id="thematiq-own-sets-warning-title" class="thematiq-panel__card-title"><?php p($l->t('Contrast warning')); ?></h2>
					<p class="thematiq-panel__fact-hint thematiq-own-sets-panel__warning-text"></p>
					<a href="#contrast" class="thematiq-bundle-panel__link"><?php p($l->t('To the contrast report')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-own-sets-bundle-title">
					<h2 id="thematiq-own-sets-bundle-title" class="thematiq-panel__card-title"><?php p($l->t('Also in the bundle')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Own token sets are included in the configuration bundle.')); ?></p>
					<a href="#bundle" class="thematiq-bundle-panel__link"><?php p($l->t('Configuration bundle')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-own-sets-gallery-title">
					<h2 id="thematiq-own-sets-gallery-title" class="thematiq-panel__card-title"><?php p($l->t('Gallery and updates')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t("Install another government's house style from the gallery. Follow the source and you see here when a new version is out.")); ?></p>
					<a href="#gallery" class="thematiq-bundle-panel__link"><?php p($l->t('Open the gallery')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-own-sets-switches-title">
					<h2 id="thematiq-own-sets-switches-title" class="thematiq-panel__card-title"><?php p($l->t('Scheduled switches')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t("Schedule a token set for a period, such as King's Day or the elections. After the end date the default set returns.")); ?></p>
					<a href="#switches" class="thematiq-bundle-panel__link"><?php p($l->t('Schedule switches')); ?></a>
				</section>
			</aside>
		</div>
	</section>
	<!-- House style per group (TqGroups), a panel of this page at #groups (design.md): groups
	     mapped to token sets for a shared instance (openspec/specs/per-group-theming/spec.md).
	     Row order is precedence, moved with buttons, not dragged. admin.js loads, edits and
	     saves; js/admin-groups-panel.js writes the counts. -->
	<section class="thematiq-panel thematiq-groups-panel" id="nldesign-group-theming" data-thematiq-panel="groups" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-groups-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-groups-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('House style per group')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Link groups to a token set, so organisations that share this Nextcloud each see their own house style. The order is the precedence: if someone is in several groups, the top row wins.')); ?></span>
					</div>
					<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('House style per group')); ?>">
						<table class="nldesign-audit-table thematiq-groups-panel__table">
							<thead>
								<tr>
									<th scope="col"><?php p($l->t('Precedence and group')); ?></th>
									<th scope="col"><?php p($l->t('Token set')); ?></th>
									<th scope="col"><?php p($l->t('Delegated')); ?></th>
									<th scope="col"><span class="hidden-visually"><?php p($l->t('Order and remove')); ?></span></th>
								</tr>
							</thead>
							<tbody id="nldesign-group-theming-list" class="nldesign-group-theming-list">
								<tr><td colspan="4" class="settings-hint"><?php p($l->t('Loading group mappings…')); ?></td></tr>
							</tbody>
						</table>
					</div>
					<div class="thematiq-css-panel__actions">
						<button type="button" id="nldesign-group-theming-add" class="thematiq-groups-panel__add" data-thematiq-icon="plus" disabled><?php p($l->t('Add connection')); ?></button>
						<span id="nldesign-group-theming-feedback" class="thematiq-css-panel__feedback nldesign-group-theming-feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="nldesign-group-theming-save" class="thematiq-css-panel__save"><?php p($l->t('Save group theme')); ?></button>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-groups-delegated-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-groups-delegated-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Delegated to sub-admins')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead thematiq-groups-panel__delegated"></span>
					</div>
					<p class="thematiq-groups-panel__text"><?php p($l->t("Tick Sub-admins choose to let a group's sub-admins pick the house style themselves, from the token sets you allow. They choose under Personal settings, Appearance and accessibility.")); ?></p>
					<?php // The allowed sets of one delegated group, as TqGroups draws them; admin.js fills it. ?>
					<div id="nldesign-group-delegation" class="nldesign-group-delegation" hidden>
						<div class="nldesign-group-delegation__group">
							<label for="nldesign-group-delegation-group"><?php p($l->t('Group')); ?></label>
							<select id="nldesign-group-delegation-group"></select>
						</div>
						<fieldset class="nldesign-group-delegation__allowed">
							<legend><?php p($l->t('Allowed token sets')); ?></legend>
							<div id="nldesign-group-delegation-sets" class="nldesign-group-delegation__sets"></div>
						</fieldset>
					</div>
					<p class="thematiq-switches-panel__applies">
						<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
						<span><?php p($l->t("A sub-admin chooses from this list only. Every choice goes in the log with the sub-admin's name.")); ?></span>
					</p>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-groups-differs-title">
					<h2 id="thematiq-groups-differs-title" class="thematiq-panel__card-title"><?php p($l->t('What differs per group')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Only the thematiq token set differs per group. Logo, email template and the rest of the Nextcloud house style always follow the default token set.')); ?></p>
					<div class="thematiq-css-panel__rules">
						<div><span><?php p($l->t('Default token set')); ?></span><strong class="thematiq-groups-panel__default"></strong></div>
						<div><span><?php p($l->t('Linked groups')); ?></span><strong class="thematiq-groups-panel__linked"></strong></div>
						<div><span><?php p($l->t('Delegated')); ?></span><strong class="thematiq-groups-panel__delegated-count"></strong></div>
					</div>
					<!-- The default token set is the one picked under Active token set on General. -->
					<a href="#general" class="thematiq-bundle-panel__link"><?php p($l->t('Change default token set')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-groups-subadmin-title">
					<h2 id="thematiq-groups-subadmin-title" class="thematiq-panel__card-title"><?php p($l->t('What a sub-admin sees')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Under Appearance and accessibility, the card House style of my groups, with the allowed token sets per group.')); ?></p>
					<a href="../user/theming" class="thematiq-bundle-panel__link"><?php p($l->t('View personal settings')); ?></a>
				</section>
				<!-- The latest group theme change from the log; js/admin-groups-panel.js fills it. -->
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-groups-last-change-title">
					<h2 id="thematiq-groups-last-change-title" class="thematiq-panel__card-title"><?php p($l->t('Last change')); ?></h2>
					<p class="thematiq-panel__fact-hint thematiq-groups-panel__last-change"><?php p($l->t('No group theme has changed yet.')); ?></p>
					<a href="#log" class="thematiq-bundle-panel__link"><?php p($l->t('Open log')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-groups-brands-title">
					<h2 id="thematiq-groups-brands-title" class="thematiq-panel__card-title"><?php p($l->t('Brand per app')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Give an app its own brand, or exempt it from the house style. Choose the mobile logo and the home screen icon here too.')); ?></p>
					<a href="#brands" class="thematiq-bundle-panel__link"><?php p($l->t('Set up brand per app')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card thematiq-panel__entry" aria-labelledby="thematiq-groups-email-title">
					<h2 id="thematiq-groups-email-title" class="thematiq-panel__card-title"><?php p($l->t('Email and documents')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Put the house style on every email Nextcloud sends and on the documents apps make.')); ?></p>
					<a href="#email" class="thematiq-bundle-panel__link"><?php p($l->t('Set up email and documents')); ?></a>
				</section>
			</aside>
		</div>
	</section>
	<!-- Brand per app (TqBrandPerApp), a panel of this page at #brands (design.md): the workspace's
	     mobile logo and home screen icon (openspec/changes/mobile-logo-and-touch-icon, filled by
	     js/admin-workspace-icons.js), an app's own token set and logos
	     (openspec/specs/per-app-theming/spec.md, js/admin-app-brands.js) and the apps the house
	     style applies to (admin.js). js/admin-brands-panel.js writes the counts. -->
	<section class="thematiq-panel thematiq-brands-panel" data-thematiq-panel="brands" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card nldesign-workspace-icons" id="nldesign-workspace-icons" aria-labelledby="thematiq-brands-icons-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-brands-icons-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Mobile logo and home screen icon')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('The header shows the mobile logo on screens narrower than 1024 pixels. A phone shows the home screen icon when someone adds the workspace to its home screen. Without these images Nextcloud uses the logo and the favicon. The favicon in the browser tab does not change.')); ?></span>
					</div>
					<div id="nldesign-workspace-icons-list" class="nldesign-workspace-icons-list"></div>
					<span id="nldesign-workspace-icons-feedback" class="thematiq-css-panel__feedback" role="status" aria-live="polite"></span>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Both images apply to the whole workspace, whichever token set is active. A brand per app keeps its own small logo.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card nldesign-app-brands" id="nldesign-app-brands" aria-labelledby="thematiq-brands-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-brands-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Brand per app')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t("Give an app its own house style and logo, such as a knowledge base or a participation platform. On that app's pages the brand replaces the house style, for everyone. Other pages stay as they are.")); ?></span>
					</div>
					<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('Brand per app')); ?>">
						<table data-column-controls class="nldesign-audit-table thematiq-brands-panel__table">
							<thead>
								<tr>
									<th scope="col"><?php p($l->t('App')); ?></th>
									<th scope="col"><?php p($l->t('Token set')); ?></th>
									<th scope="col"><?php p($l->t('Logos')); ?></th>
									<th scope="col"><?php p($l->t('Contrast')); ?></th>
									<th scope="col"><span class="hidden-visually"><?php p($l->t('Actions')); ?></span></th>
								</tr>
							</thead>
							<tbody id="nldesign-app-brands-list" class="nldesign-app-brands-list"></tbody>
						</table>
					</div>
					<h3 class="thematiq-brands-panel__subtitle"><?php p($l->t('Add brand')); ?></h3>
					<div class="thematiq-brands-panel__fields">
						<div class="thematiq-fonts-panel__field">
							<label for="nldesign-app-brands-app"><?php p($l->t('App')); ?></label>
							<select id="nldesign-app-brands-app"></select>
						</div>
						<div class="thematiq-fonts-panel__field">
							<label for="nldesign-app-brands-set"><?php p($l->t('Token set')); ?></label>
							<select id="nldesign-app-brands-set"></select>
						</div>
					</div>
					<div class="thematiq-brands-panel__fields">
						<div class="thematiq-fonts-panel__field nldesign-app-brands-new-logo">
							<span id="nldesign-app-brands-new-large-label" class="nldesign-app-brands-new-logo__label"><?php p($l->t('Large logo')); ?> <span class="nldesign-app-brands-new-logo__optional"><?php p($l->t('(optional)')); ?></span></span>
							<span class="nldesign-file-pick">
								<input type="file" id="nldesign-app-brands-new-large" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-labelledby="nldesign-app-brands-new-large-label">
								<button type="button" class="button" id="nldesign-app-brands-new-large-btn" data-thematiq-icon="image" aria-labelledby="nldesign-app-brands-new-large-label nldesign-app-brands-new-large-btn"><?php p($l->t('Choose logo')); ?></button>
								<span class="nldesign-file-pick__name" id="nldesign-app-brands-new-large-name"><?php p($l->t('No file chosen')); ?></span>
							</span>
						</div>
						<div class="thematiq-fonts-panel__field nldesign-app-brands-new-logo">
							<span id="nldesign-app-brands-new-small-label" class="nldesign-app-brands-new-logo__label"><?php p($l->t('Small logo')); ?> <span class="nldesign-app-brands-new-logo__optional"><?php p($l->t('(optional)')); ?></span></span>
							<span class="nldesign-file-pick">
								<input type="file" id="nldesign-app-brands-new-small" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-labelledby="nldesign-app-brands-new-small-label">
								<button type="button" class="button" id="nldesign-app-brands-new-small-btn" data-thematiq-icon="image" aria-labelledby="nldesign-app-brands-new-small-label nldesign-app-brands-new-small-btn"><?php p($l->t('Choose logo')); ?></button>
								<span class="nldesign-file-pick__name" id="nldesign-app-brands-new-small-name"><?php p($l->t('No file chosen')); ?></span>
							</span>
						</div>
					</div>
					<div class="thematiq-css-panel__actions">
						<span id="nldesign-app-brands-feedback" class="thematiq-css-panel__feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" class="thematiq-css-panel__save" id="nldesign-app-brands-add"><?php p($l->t('Save brand')); ?></button>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card nldesign-app-theming" id="nldesign-app-theming" aria-labelledby="thematiq-brands-apps-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-brands-apps-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Theme per app')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Choose which apps the thematiq house style applies to. An excluded app draws its pages with the Nextcloud default style, including the top bar on those pages.')); ?></span>
					</div>
					<div id="nldesign-app-theming-list" class="nldesign-app-theming-list" role="group" aria-label="<?php p($l->t('Theme per app')); ?>">
						<p class="settings-hint"><?php p($l->t('Loading apps…')); ?></p>
					</div>
					<div class="thematiq-css-panel__actions">
						<span id="nldesign-app-theming-count" class="nldesign-app-theming-count" aria-live="polite"></span>
						<span id="nldesign-app-theming-feedback" class="thematiq-css-panel__feedback nldesign-app-theming-feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="nldesign-app-theming-more" class="button nldesign-app-theming-more" aria-controls="nldesign-app-theming-list" hidden><?php p($l->t('Show more')); ?></button>
						<button type="button" id="nldesign-app-theming-save" class="thematiq-css-panel__save"><?php p($l->t('Save theme per app')); ?></button>
					</div>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<?php // The first brand as everyone sees it (TqBrandPerApp's Example card); js/admin-app-brands.js fills and shows it. ?>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card nldesign-app-brand-example" id="nldesign-app-brand-example" aria-labelledby="nldesign-app-brand-example-title" hidden>
					<h2 id="nldesign-app-brand-example-title" class="thematiq-panel__card-title"></h2>
					<div class="nldesign-app-brand-example__frame" aria-hidden="true">
						<div class="nldesign-app-brand-example__bar"><span class="nldesign-app-brand-example__icon"></span><span class="nldesign-app-brand-example__app"></span><span class="nldesign-app-brand-example__spacer"></span><span class="nldesign-app-brand-example__avatar"></span></div>
						<div class="nldesign-app-brand-example__body"><span class="nldesign-app-brand-example__primary"><?php p($l->t('Primary button')); ?></span><span class="nldesign-app-brand-example__secondary"><?php p($l->t('Second button')); ?></span></div>
					</div>
					<p class="thematiq-panel__fact-hint nldesign-app-brand-example__text"></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-brands-two-title">
					<h2 id="thematiq-brands-two-title" class="thematiq-panel__card-title"><?php p($l->t('Two settings, two questions')); ?></h2>
					<div class="thematiq-css-panel__rules">
						<div><span><?php p($l->t('Theme per app')); ?></span><strong><?php p($l->t('House style on or off')); ?></strong></div>
						<div><span><?php p($l->t('Brand per app')); ?></span><strong><?php p($l->t('Which house style')); ?></strong></div>
					</div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Theme per app turns the thematiq house style on or off per app. Brand per app chooses which token set and logo an app gets.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-brands-bundle-title">
					<h2 id="thematiq-brands-bundle-title" class="thematiq-panel__card-title"><?php p($l->t('Also in the bundle')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Brands and excluded apps travel in the configuration bundle to test, acceptance and production.')); ?></p>
					<a href="#bundle" class="thematiq-bundle-panel__link"><?php p($l->t('Configuration bundle')); ?></a>
				</section>
			</aside>
		</div>
	</section>
	<!-- Email and documents (TqEmailDocuments), a panel of this page at #email (design.md): the
	     mail template with its compliance footer, and the document house style profile that fleet
	     apps read for letters and PDF exports (openspec/specs/document-house-style/spec.md).
	     admin.js and js/admin-documents.js fill and save; js/admin-email-panel.js draws the examples. -->
	<section class="thematiq-panel thematiq-email-panel" data-thematiq-panel="email" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card nldesign-email-theming" id="nldesign-email-theming" aria-labelledby="thematiq-email-title"
					data-state="<?php p($_['emailThemingState']['state']); ?>"
					data-config-read-only="<?php p((string)(int)($_['emailThemingState']['configReadOnly'] === true)); ?>"
					data-foreign-class="<?php p($_['emailThemingState']['foreignClass'] ?? ''); ?>">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-email-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Email template')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('For the mails Nextcloud itself sends. The footer goes under every mail.')); ?></span>
					</div>
					<?php if ($_['emailThemingState']['state'] === 'foreign'): ?>
						<p class="thematiq-fonts-panel__notice nldesign-email-foreign-note" role="alert"><?php p(str_replace('{class}', (string)($_['emailThemingState']['foreignClass']), $l->t('A different mail template class is already configured ({class}); nldesign will not overwrite it.'))); ?></p>
					<?php endif; ?>
					<div class="thematiq-css-panel__check">
						<input type="checkbox" name="nldesign-email-theming-enabled" id="nldesign-email-theming-enabled" aria-describedby="thematiq-email-enabled-hint"
							<?php if ($_['emailThemingState']['state'] === 'enabled'): ?>checked<?php endif; ?>
							<?php if ($_['emailThemingState']['state'] === 'foreign'): ?>disabled<?php endif; ?>>
						<label for="nldesign-email-theming-enabled"><?php p($l->t('Use NL Design email template')); ?></label>
						<span id="thematiq-email-enabled-hint" class="thematiq-panel__fact-hint"><?php p($l->t('Password reset, share notifications and other system mails get the colour and logo of the active token set. If you turn thematiq off later, Nextcloud falls back to the default template by itself: mail never stops.')); ?></span>
					</div>
					<!-- autocomplete="off": instance-wide values about the organisation, not the admin's own details (WCAG 2.2 SC 1.3.5). -->
					<div class="nldesign-email-footer-fields thematiq-email-panel__fields">
						<div class="thematiq-fonts-panel__field">
							<label for="nldesign-email-footer-org-name"><?php p($l->t('Organisation name')); ?></label>
							<input type="text" id="nldesign-email-footer-org-name" class="nldesign-email-footer-input" autocomplete="off" value="<?php p($_['emailFooterConfig']['orgName']); ?>" placeholder="<?php p($l->t('e.g. Gemeente Voorbeeld')); ?>" maxlength="2048">
						</div>
						<div class="thematiq-fonts-panel__field">
							<label for="nldesign-email-footer-accessibility-url"><?php p($l->t('Link to accessibility statement')); ?></label>
							<input type="url" id="nldesign-email-footer-accessibility-url" class="nldesign-email-footer-input" autocomplete="off" value="<?php p($_['emailFooterConfig']['accessibilityUrl']); ?>" placeholder="https://example.org/toegankelijkheidsverklaring" maxlength="2048">
						</div>
						<div class="thematiq-fonts-panel__field">
							<label for="nldesign-email-footer-privacy-url"><?php p($l->t('Link to privacy statement')); ?></label>
							<input type="url" id="nldesign-email-footer-privacy-url" class="nldesign-email-footer-input" autocomplete="off" value="<?php p($_['emailFooterConfig']['privacyUrl']); ?>" placeholder="https://example.org/privacy" maxlength="2048">
						</div>
					</div>
					<p class="thematiq-fonts-panel__notice" id="nldesign-email-occ-hint" role="alert" style="display:none"><?php p($l->t('config.php is read-only. Run one of the commands under If config.php is read-only.')); ?></p>
					<div class="thematiq-css-panel__actions">
						<span id="nldesign-email-theming-feedback" class="thematiq-css-panel__feedback nldesign-email-theming-feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="nldesign-email-theming-save" class="thematiq-css-panel__save"><?php p($l->t('Save email template')); ?></button>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card nldesign-documents" id="nldesign-documents" aria-labelledby="thematiq-documents-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-documents-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Documents')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Apps that make letters and PDF exports use these values, so documents follow the house style. Without uploads they take the logo of the house style and the footer of the email.')); ?></span>
					</div>
					<div class="thematiq-email-panel__fields">
						<div class="thematiq-fonts-panel__field nldesign-documents-upload">
							<label id="nldesign-documents-logo-label" for="nldesign-documents-logo"><?php p($l->t('Document logo')); ?></label>
							<div class="nldesign-file-pick">
								<input type="file" id="nldesign-documents-logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
								<button type="button" class="button" id="nldesign-documents-logo-btn" data-thematiq-icon="image" aria-labelledby="nldesign-documents-logo-label nldesign-documents-logo-btn"><?php p($l->t('Choose file')); ?></button>
								<span class="nldesign-file-pick__name" id="nldesign-documents-logo-name"><?php p($l->t('No file chosen')); ?></span>
							</div>
							<button type="button" class="button thematiq-email-panel__remove" id="nldesign-documents-logo-remove" hidden><?php p($l->t('Remove document logo')); ?></button>
							<span class="thematiq-panel__fact-hint"><?php p($l->t('PNG, JPEG, WebP or SVG, at most 2 MB')); ?></span>
						</div>
						<div class="thematiq-fonts-panel__field nldesign-documents-upload">
							<label id="nldesign-documents-cover-label" for="nldesign-documents-cover"><?php p($l->t('Cover image')); ?></label>
							<div class="nldesign-file-pick">
								<input type="file" id="nldesign-documents-cover" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
								<button type="button" class="button" id="nldesign-documents-cover-btn" data-thematiq-icon="image" aria-labelledby="nldesign-documents-cover-label nldesign-documents-cover-btn"><?php p($l->t('Choose file')); ?></button>
								<span class="nldesign-file-pick__name" id="nldesign-documents-cover-name"><?php p($l->t('No file chosen')); ?></span>
							</div>
							<button type="button" class="button thematiq-email-panel__remove" id="nldesign-documents-cover-remove" hidden><?php p($l->t('Remove cover image')); ?></button>
							<span class="thematiq-panel__fact-hint"><?php p($l->t('PNG, JPEG, WebP or SVG, at most 2 MB')); ?></span>
						</div>
					</div>
					<div class="thematiq-fonts-panel__field">
						<label for="nldesign-documents-footer-line"><?php p($l->t('Extra footer line')); ?></label>
						<input type="text" id="nldesign-documents-footer-line" maxlength="200" aria-describedby="thematiq-documents-footer-hint">
						<span id="thematiq-documents-footer-hint" class="thematiq-panel__fact-hint"><?php p($l->t('At most 200 characters. Goes under the email footer.')); ?></span>
					</div>
					<div class="thematiq-css-panel__actions">
						<span id="nldesign-documents-feedback" class="thematiq-css-panel__feedback" role="status" aria-live="polite"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" class="thematiq-css-panel__save" id="nldesign-documents-footer-save"><?php p($l->t('Save footer line')); ?></button>
					</div>
					<div class="thematiq-email-panel__receives">
						<h3 class="thematiq-email-panel__receives-title"><?php p($l->t('What apps receive')); ?></h3>
						<div class="nldesign-documents-preview" id="nldesign-documents-preview" aria-live="polite"></div>
					</div>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-email-example-title">
					<h2 id="thematiq-email-example-title" class="thematiq-panel__card-title"><?php p($l->t('Example: email')); ?></h2>
					<div class="thematiq-email-panel__mail" role="img" aria-label="<?php p($l->t('Example of a system mail in the house style')); ?>">
						<div class="thematiq-email-panel__subject"><?php p($l->t('Subject: Pieter Jansen shared "Raadsvoorstel Havenpark" with you')); ?></div>
						<div class="thematiq-email-panel__body">
							<span class="thematiq-email-panel__logo"></span>
							<strong><?php p($l->t('A file was shared with you')); ?></strong>
							<span><?php p($l->t('Pieter Jansen shared Raadsvoorstel Havenpark.pdf with you.')); ?></span>
							<span class="thematiq-email-panel__button"><?php p($l->t('Open')); ?></span>
						</div>
						<div class="thematiq-email-panel__foot"><span class="thematiq-email-panel__org"></span><br><span class="thematiq-email-panel__link"><?php p($l->t('Accessibility')); ?></span> · <span class="thematiq-email-panel__link"><?php p($l->t('Privacy')); ?></span></div>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-email-letter-title">
					<h2 id="thematiq-email-letter-title" class="thematiq-panel__card-title"><?php p($l->t('Example: letter')); ?></h2>
					<div class="thematiq-email-panel__letter" role="img" aria-label="<?php p($l->t('Example of a letter in the house style')); ?>">
						<div class="thematiq-email-panel__letter-logo"></div>
						<span class="thematiq-email-panel__letter-rule"></span>
						<strong><?php p($l->t('Decision on your application')); ?></strong>
						<span class="thematiq-email-panel__letter-line"></span>
						<span class="thematiq-email-panel__letter-line"></span>
						<span class="thematiq-email-panel__letter-line"></span>
						<span class="thematiq-preview__spacer"></span>
						<span class="thematiq-email-panel__letter-foot"></span>
					</div>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('This is how an app reads the document values, for example for a decision letter.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-email-other-title">
					<h2 id="thematiq-email-other-title" class="thematiq-panel__card-title"><?php p($l->t('If there is already another template')); ?></h2>
					<p class="thematiq-panel__fact-hint thematiq-email-panel__notice"><?php p($l->t('If another email template is already set, thematiq does not overwrite it: the checkbox is then off and cannot be used.')); ?></p>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('A link in the footer must start with http:// or https://. Otherwise thematiq saves nothing and you see which field is wrong.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-email-readonly-title">
					<h2 id="thematiq-email-readonly-title" class="thematiq-panel__card-title"><?php p($l->t('If config.php is read-only')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Then thematiq cannot enable the template itself. Run one of these commands yourself:')); ?></p>
					<code class="thematiq-code-block" id="nldesign-email-occ-enable" tabindex="0" role="region" aria-label="<?php p($l->t('occ command to enable the email template')); ?>"><?php p($_['occEnableCommand']); ?></code>
					<code class="thematiq-code-block" id="nldesign-email-occ-disable" tabindex="0" role="region" aria-label="<?php p($l->t('occ command to disable the email template')); ?>"><?php p($_['occDisableCommand']); ?></code>
				</section>
			</aside>
		</div>
	</section>
	<!-- Environment marker (TqEnvironmentMarker), a panel of this page at #environment (design.md):
	     the OTAP environment this server declares in config.php, read-only
	     (openspec/specs/environment-marker/spec.md), and what each marker looks like. -->
	<section class="thematiq-panel thematiq-environment-panel" data-thematiq-panel="environment" aria-labelledby="thematiq-page-title" hidden>
		<?php
		$environmentMarkers = [
			'development' => $l->t('Development environment'),
			'test' => $l->t('Test environment'),
			'acceptance' => $l->t('Acceptance environment'),
		];
		$environmentLine = $l->t('No environment set');
		$environmentNote = $l->t('No page of this server carries a marker.');
		if ($_['environment'] !== '') {
			$environmentLine = str_replace('{environment}', (string)($_['environment']), $l->t('Environment: {environment}, set in config.php'));
		}
		if ($_['environment'] !== '' && $_['environment'] !== 'production') {
			$environmentNote = str_replace('{marker}', (string)(($environmentMarkers[$_['environment']] ?? $l->t('Unknown environment'))), $l->t('Every page of this server carries the marker {marker}.'));
		}
		?>
		<p class="thematiq-environment-panel__line" hidden><?php p($environmentLine); ?></p>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-environment-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-environment-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Environment of this server')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Read-only. No button on this page changes the value.')); ?></span>
					</div>
					<?php if ($_['environment'] !== ''): ?>
						<div class="thematiq-environment-panel__now">
							<span class="nldesign-environment__chip"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 4.6V9.4C2 10.3 2.5 11 3.2 11H20.9C21.5 11 22.1 10.3 22.1 9.4V4.6C22 3.7 21.5 3 20.8 3H3.2C2.5 3 2 3.7 2 4.6M10 8V6H9V8H10M5 8H7V6H5V8M20 9H4V5H20V9M2 14.6V19.4C2 20.3 2.5 21 3.2 21H20.9C21.5 21 22.1 20.3 22.1 19.4V14.6C22.1 13.7 21.6 13 20.9 13H3.2C2.5 13 2 13.7 2 14.6M10 18V16H9V18H10M5 18H7V16H5V18M20 19H4V15H20V19Z" /></svg><?php p(str_replace('{environment}', (string)($_['environment']), $l->t('Environment: {environment}'))); ?></span>
							<span class="thematiq-environment-panel__marker"><?php p($environmentNote); ?></span>
						</div>
					<?php endif; ?>
					<p class="thematiq-groups-panel__text"><?php p($l->t('The environment belongs to the server, not to the database. That is why it sits in config.php and you can only read it here. A database copied from production to test thus keeps the label test.')); ?></p>
					<?php if ($_['environment'] !== ''): ?>
						<h3 class="thematiq-brands-panel__subtitle"><?php p($l->t('Change the environment')); ?></h3>
					<?php else: ?>
						<h3 class="thematiq-brands-panel__subtitle"><?php p($l->t('If no environment is set')); ?></h3>
					<?php endif; ?>
					<div class="thematiq-environment-panel__box">
						<?php if ($_['environment'] !== ''): ?>
							<p class="thematiq-groups-panel__text"><?php p($l->t('To change the environment, set it in config.php with:')); ?></p>
						<?php else: ?>
							<p class="thematiq-groups-panel__text"><?php p($l->t('No environment is set, so no page is marked. Set the environment in config.php with:')); ?></p>
						<?php endif; ?>
						<code class="thematiq-code-block"><?php p($_['environmentCommand']); ?></code>
					</div>
					<p class="thematiq-groups-panel__text"><?php p($l->t('Or directly in config.php, for example from your Helm values or deployment scripts:')); ?></p>
					<code class="thematiq-code-block">'thematiq.environment' =&gt; 'acceptance',</code>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-environment-looks-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-environment-looks-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('What the marker looks like')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('A thin stripe at the top of the screen, with a label hanging from it.')); ?></span>
					</div>
					<div class="thematiq-environment-panel__samples">
							<figure class="thematiq-environment-panel__sample">
								<div class="thematiq-environment-panel__screen" aria-hidden="true">
									<div class="thematiq-environment-panel__stripe thematiq-env-marker--development"><span class="thematiq-env-marker--development"><?php p($l->t('Development environment')); ?></span></div>
									<div class="thematiq-environment-panel__bar"><span class="thematiq-environment-panel__logo"></span><span class="thematiq-environment-panel__app">Dossiq</span><span class="thematiq-environment-panel__search"></span><span class="thematiq-environment-panel__avatar"></span></div><div class="thematiq-environment-panel__ground"></div>
								</div>
								<figcaption><strong><?php p($l->t('Development environment')); ?></strong><span><?php p(str_replace('{prefix}', $l->t('[Development]'), $l->t('Tab: {prefix} Cases - Dossiq'))); ?></span></figcaption>
							</figure>
							<figure class="thematiq-environment-panel__sample">
								<div class="thematiq-environment-panel__screen" aria-hidden="true">
									<div class="thematiq-environment-panel__stripe thematiq-env-marker--test"><span class="thematiq-env-marker--test"><?php p($l->t('Test environment')); ?></span></div>
									<div class="thematiq-environment-panel__bar"><span class="thematiq-environment-panel__logo"></span><span class="thematiq-environment-panel__app">Dossiq</span><span class="thematiq-environment-panel__search"></span><span class="thematiq-environment-panel__avatar"></span></div><div class="thematiq-environment-panel__ground"></div>
								</div>
								<figcaption><strong><?php p($l->t('Test environment')); ?></strong><span><?php p(str_replace('{prefix}', $l->t('[Test]'), $l->t('Tab: {prefix} Cases - Dossiq'))); ?></span></figcaption>
							</figure>
							<figure class="thematiq-environment-panel__sample">
								<div class="thematiq-environment-panel__screen" aria-hidden="true">
									<div class="thematiq-environment-panel__stripe thematiq-env-marker--acceptance"><span class="thematiq-env-marker--acceptance"><?php p($l->t('Acceptance environment')); ?></span></div>
									<div class="thematiq-environment-panel__bar"><span class="thematiq-environment-panel__logo"></span><span class="thematiq-environment-panel__app">Dossiq</span><span class="thematiq-environment-panel__search"></span><span class="thematiq-environment-panel__avatar"></span></div><div class="thematiq-environment-panel__ground"></div>
								</div>
								<figcaption><strong><?php p($l->t('Acceptance environment')); ?></strong><span><?php p(str_replace('{prefix}', $l->t('[Acceptance]'), $l->t('Tab: {prefix} Cases - Dossiq'))); ?></span></figcaption>
							</figure>
					</div>
					<!-- A fixed reference of five rows: its headers get no sort or filter (REQ-ASET-104). -->
					<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('What the marker looks like')); ?>">
						<table class="nldesign-audit-table thematiq-environment-panel__table">
							<thead><tr><th scope="col"><?php p($l->t('Value in config.php')); ?></th><th scope="col"><?php p($l->t('Marker')); ?></th><th scope="col"><?php p($l->t('Tab title starts with')); ?></th></tr></thead>
							<tbody>
								<tr><td><code>development</code></td><td><span class="thematiq-environment-panel__pill thematiq-env-marker--development"><?php p($l->t('Development environment')); ?></span></td><td><?php p($l->t('[Development]')); ?></td></tr>
								<tr><td><code>test</code></td><td><span class="thematiq-environment-panel__pill thematiq-env-marker--test"><?php p($l->t('Test environment')); ?></span></td><td><?php p($l->t('[Test]')); ?></td></tr>
								<tr><td><code>acceptance</code></td><td><span class="thematiq-environment-panel__pill thematiq-env-marker--acceptance"><?php p($l->t('Acceptance environment')); ?></span></td><td><?php p($l->t('[Acceptance]')); ?></td></tr>
								<tr><td><code>production</code> <?php p($l->t('or empty')); ?></td><td><?php p($l->t('no marker')); ?></td><td><?php p($l->t('nothing')); ?></td></tr>
								<tr><td><?php p($l->t('anything else')); ?></td><td><span class="thematiq-environment-panel__pill thematiq-env-marker--test"><?php p($l->t('Unknown environment')); ?></span></td><td><?php p($l->t('[Unknown]')); ?></td></tr>
							</tbody>
						</table>
					</div>
					<p class="thematiq-groups-panel__text thematiq-environment-panel__note"><?php p($l->t('The stripe sits at the top of every page, also on the sign-in page, on public share pages and in apps you excluded from the house style. The label is text, so it does not depend on colour alone. A screen reader reads it as the first note.')); ?></p>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-environment-colours-title">
					<h2 id="thematiq-environment-colours-title" class="thematiq-panel__card-title"><?php p($l->t('Fixed colours')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('The colours of the stripe do not follow your house style. So a brand colour can never make a test environment look like production. Every pair reaches 4.5 to 1.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-environment-typo-title">
					<h2 id="thematiq-environment-typo-title" class="thematiq-panel__card-title"><?php p($l->t('A typo')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('A value outside the list shows Unknown environment and writes a warning with that value in the Nextcloud log. So a typo never makes a server look like production.')); ?></p>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-environment-bundle-title">
					<h2 id="thematiq-environment-bundle-title" class="thematiq-panel__card-title"><?php p($l->t('Not in the bundle')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('The configuration bundle never includes the environment. It is the only value that must differ per environment.')); ?></p>
					<a href="#bundle" class="thematiq-bundle-panel__link"><?php p($l->t('Go to the configuration bundle')); ?></a>
				</section>
			</aside>
		</div>
	</section>
	<?php // phpcs:enable Squiz.NamingConventions.ValidVariableName.NotCamelCaps,Generic.Files.LineLength ?>



	<?php // phpcs:disable Generic.Files.LineLength -- the panel keeps the board's markup on one line per element. ?>
	<!-- Own tokens (TqOwnTokens), a panel of this page at #own-tokens (design.md): your own
	     tokens and the deprecations list (authoring-token-lifecycle). js/ownTokens.js draws the
	     tables and opens the dialogs below; js/admin-own-tokens-panel.js writes the counts. -->
	<section class="thematiq-panel thematiq-own-tokens-panel nldesign-own-tokens" id="nldesign-own-tokens" data-thematiq-panel="own-tokens" aria-labelledby="thematiq-page-title" hidden>
		<div class="thematiq-panel__columns">
			<div class="thematiq-panel__main">
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="thematiq-own-tokens-title">
					<div class="thematiq-css-panel__head">
						<h2 id="thematiq-own-tokens-title" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Your own tokens')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Add your own token, such as a brand accent. The name starts with --nldesign-org-. Custom CSS and apps can read it straight away, for example var(--nldesign-org-brand-accent).')); ?></span>
					</div>
					<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('Your own tokens')); ?>">
						<table data-column-controls class="nldesign-audit-table thematiq-own-tokens-panel__table">
							<thead><tr><th scope="col"><?php p($l->t('Token')); ?></th><th scope="col"><?php p($l->t('Kind')); ?></th><th scope="col"><?php p($l->t('Value')); ?></th><th scope="col"><?php p($l->t('Description')); ?></th><th scope="col"><span class="hidden-visually"><?php p($l->t('Actions')); ?></span></th></tr></thead>
							<tbody class="nldesign-own-token-list" id="nldesign-own-token-list"></tbody>
						</table>
					</div>
					<div class="thematiq-css-panel__actions">
						<span class="thematiq-panel__fact-hint thematiq-own-tokens-panel__count"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="nldesign-own-token-add" data-thematiq-icon="plus" class="thematiq-groups-panel__add"><?php p($l->t('Add token')); ?></button>
					</div>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-fonts-panel__card" aria-labelledby="nldesign-deprecations-heading">
					<div class="thematiq-css-panel__head">
						<h2 id="nldesign-deprecations-heading" class="thematiq-panel__card-title thematiq-css-panel__title"><?php p($l->t('Deprecated tokens')); ?></h2>
						<span class="thematiq-panel__fact-hint thematiq-css-panel__lead"><?php p($l->t('Tell the teams that use the house style that a token is going away: which token replaces it and when it can be removed. Deprecating never changes a value.')); ?></span>
					</div>
					<div class="nldesign-audit-scroll" tabindex="0" role="region" aria-label="<?php p($l->t('Deprecated tokens')); ?>">
						<table data-column-controls class="nldesign-audit-table thematiq-own-tokens-panel__table">
							<thead><tr><th scope="col"><?php p($l->t('Token')); ?></th><th scope="col"><?php p($l->t('Severity')); ?></th><th scope="col"><?php p($l->t('Replacement')); ?></th><th scope="col"><?php p($l->t('Message')); ?></th><th scope="col"><span class="hidden-visually"><?php p($l->t('Actions')); ?></span></th></tr></thead>
							<tbody class="nldesign-deprecations" id="nldesign-deprecation-list"></tbody>
						</table>
					</div>
					<div class="thematiq-css-panel__actions">
						<span class="thematiq-panel__fact-hint thematiq-own-tokens-panel__deprecated"></span>
						<span class="thematiq-preview__spacer"></span>
						<button type="button" id="nldesign-deprecation-add" data-thematiq-icon="deprecate" class="thematiq-groups-panel__add"><?php p($l->t('Deprecate token')); ?></button>
					</div>
					<p id="nldesign-own-tokens-status" class="thematiq-panel__fact-hint" role="status" aria-live="polite"></p>
				</section>
			</div>
			<aside class="thematiq-panel__aside" aria-label="<?php p($l->t('Explanation')); ?>">
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-own-tokens-css-title">
					<h2 id="thematiq-own-tokens-css-title" class="thematiq-panel__card-title"><?php p($l->t('Use in custom CSS')); ?></h2>
					<code class="thematiq-code-block">.zd-banner { border-top: 4px solid var(--nldesign-org-brand-accent); }</code>
					<a href="#css" class="thematiq-bundle-panel__link"><?php p($l->t('To custom CSS')); ?></a>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-own-tokens-apps-title">
					<h2 id="thematiq-own-tokens-apps-title" class="thematiq-panel__card-title"><?php p($l->t('For apps')); ?></h2>
					<p class="thematiq-panel__fact-hint"><?php p($l->t('Apps read the list of deprecated tokens through the API and show a notice to their developers.')); ?></p>
					<code class="thematiq-code-block">/apps/thematiq/api/token-deprecations</code>
				</section>
				<section class="thematiq-card thematiq-panel__card thematiq-css-panel__aside-card" aria-labelledby="thematiq-own-tokens-rules-title">
					<h2 id="thematiq-own-tokens-rules-title" class="thematiq-panel__card-title"><?php p($l->t('Rules for a name')); ?></h2>
					<div class="thematiq-css-panel__rules">
						<div><span><?php p($l->t('Starts with')); ?></span><strong>--nldesign-org-</strong></div>
						<div><span><?php p($l->t('Characters')); ?></span><strong><?php p($l->t('lower-case letters, digits, hyphens')); ?></strong></div>
						<div><span><?php p($l->t('Length')); ?></span><strong><?php p($l->t('at most 48')); ?></strong></div>
						<div><span><?php p($l->t('Types')); ?></span><strong><?php p($l->t('colour, text, duration, easing')); ?></strong></div>
					</div>
				</section>
			</aside>
		</div>
	</section>
	<?php // phpcs:enable Generic.Files.LineLength ?>

	<?php // phpcs:disable Generic.Files.LineLength -- the dialogs keep the board's markup on one line per element. ?>
	<!-- Add a token and Deprecate a token, drawn as the TqAddToken and
	     TqDeprecateToken boards in the admin dialog frame (css/admin-dialog.css).
	     js/ownTokens.js opens, fills and saves them. -->
	<dialog id="nldesign-own-token-dialog" class="nldesign-own-dialog thematiq-admin-dialog" aria-labelledby="nldesign-own-token-dialog-title" style="max-width: min(640px, calc(100vw - 32px))">
		<form method="dialog" class="thematiq-admin-dialog__form">
			<div class="thematiq-admin-dialog__head">
				<div class="thematiq-admin-dialog__heading">
					<span class="thematiq-admin-dialog__eyebrow"><?php p($l->t('Own tokens')); ?></span>
					<h2 id="nldesign-own-token-dialog-title" class="thematiq-admin-dialog__title nldesign-dialog-title"><?php p($l->t('Add a token')); ?></h2>
				</div>
				<button type="button" class="thematiq-admin-dialog__close nldesign-dialog-cancel" aria-label="<?php p($l->t('Close')); ?>"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg></button>
			</div>
			<div class="thematiq-admin-dialog__body">
				<div class="thematiq-admin-dialog__field">
					<label for="nldesign-own-token-slug"><?php p($l->t('Name')); ?></label>
					<div class="thematiq-admin-dialog__affix">
						<span class="nldesign-own-token-prefix" aria-hidden="true">--nldesign-org-</span>
						<input type="text" id="nldesign-own-token-slug" name="slug" required maxlength="48" pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-describedby="nldesign-own-token-slug-hint">
					</div>
					<span id="nldesign-own-token-slug-hint" class="thematiq-admin-dialog__hint"><?php p($l->t('Lowercase letters, digits and single dashes, at most 48 characters.')); ?></span>
				</div>
				<div class="thematiq-admin-dialog__grid">
					<div class="thematiq-admin-dialog__field">
						<label for="nldesign-own-token-label"><?php p($l->t('Label')); ?></label>
						<input type="text" id="nldesign-own-token-label" name="label" required maxlength="80">
					</div>
					<div class="thematiq-admin-dialog__field">
						<label for="nldesign-own-token-type"><?php p($l->t('Type')); ?></label>
						<select id="nldesign-own-token-type" name="type">
							<option value="color"><?php p($l->t('Colour')); ?></option>
							<option value="text"><?php p($l->t('Text')); ?></option>
							<option value="duration"><?php p($l->t('Duration')); ?></option>
							<option value="easing"><?php p($l->t('Easing')); ?></option>
						</select>
					</div>
				</div>
				<div class="thematiq-admin-dialog__grid">
					<div class="thematiq-admin-dialog__field">
						<label for="nldesign-own-token-value"><?php p($l->t('Value')); ?></label>
						<input type="text" id="nldesign-own-token-value" name="value" required aria-describedby="nldesign-own-token-value-hint">
						<span id="nldesign-own-token-value-hint" class="thematiq-admin-dialog__hint nldesign-own-token-colour-hint"><?php p($l->t('A colour, such as #EAF0F7 or rgb(234 240 247).')); ?></span>
					</div>
					<div class="thematiq-admin-dialog__field nldesign-own-token-dark">
						<label for="nldesign-own-token-dark"><?php p($l->t('Dark value')); ?> <span class="thematiq-admin-dialog__optional"><?php p($l->t('(optional)')); ?></span></label>
						<input type="text" id="nldesign-own-token-dark" name="darkValue" aria-describedby="nldesign-own-token-dark-hint">
						<span id="nldesign-own-token-dark-hint" class="thematiq-admin-dialog__hint"><?php p($l->t('The value for the dark theme.')); ?></span>
					</div>
				</div>
				<div class="thematiq-admin-dialog__field">
					<label for="nldesign-own-token-description"><?php p($l->t('Description')); ?> <span class="thematiq-admin-dialog__optional"><?php p($l->t('(optional)')); ?></span></label>
					<input type="text" id="nldesign-own-token-description" name="description" maxlength="500" aria-describedby="nldesign-own-token-description-hint">
					<span id="nldesign-own-token-description-hint" class="thematiq-admin-dialog__hint"><?php p($l->t('At most 500 characters. Say what the token is for.')); ?></span>
				</div>
				<div class="thematiq-admin-dialog__usage">
					<span><?php p($l->t('How to use it')); ?></span>
					<code class="thematiq-code-block nldesign-own-token-usage">background: var(--nldesign-org-…);</code>
				</div>
				<p class="nldesign-dialog-error thematiq-admin-dialog__error" role="alert"></p>
			</div>
			<div class="thematiq-admin-dialog__foot">
				<button type="button" class="thematiq-admin-dialog__button thematiq-admin-dialog__button--secondary nldesign-dialog-cancel"><?php p($l->t('Cancel')); ?></button>
				<button type="submit" class="thematiq-admin-dialog__button thematiq-admin-dialog__button--primary" data-thematiq-icon="check"><?php p($l->t('Save token')); ?></button>
			</div>
		</form>
	</dialog>

	<dialog id="nldesign-deprecation-dialog" class="nldesign-own-dialog thematiq-admin-dialog" aria-labelledby="nldesign-deprecation-dialog-title" style="max-width: min(640px, calc(100vw - 32px))">
		<form method="dialog" class="thematiq-admin-dialog__form">
			<div class="thematiq-admin-dialog__head">
				<div class="thematiq-admin-dialog__heading">
					<span class="thematiq-admin-dialog__eyebrow"><?php p($l->t('Deprecated tokens')); ?></span>
					<h2 id="nldesign-deprecation-dialog-title" class="thematiq-admin-dialog__title"><?php p($l->t('Deprecate a token')); ?></h2>
				</div>
				<button type="button" class="thematiq-admin-dialog__close nldesign-dialog-cancel" aria-label="<?php p($l->t('Close')); ?>"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg></button>
			</div>
			<div class="thematiq-admin-dialog__body">
				<div class="thematiq-admin-dialog__field">
					<label for="nldesign-deprecation-token"><?php p($l->t('Token')); ?></label>
					<input type="text" id="nldesign-deprecation-token" name="token" required placeholder="--nldesign-" aria-describedby="nldesign-deprecation-token-hint">
					<span id="nldesign-deprecation-token-hint" class="thematiq-admin-dialog__hint"><?php p($l->t('The full name of the token that goes away.')); ?></span>
				</div>
				<div class="thematiq-admin-dialog__field">
					<label for="nldesign-deprecation-severity"><?php p($l->t('Severity')); ?></label>
					<select id="nldesign-deprecation-severity" name="severity">
						<option value="warning" selected><?php p($l->t('Warning')); ?></option>
						<option value="info"><?php p($l->t('Info')); ?></option>
						<option value="critical"><?php p($l->t('Critical')); ?></option>
					</select>
				</div>
				<div class="thematiq-admin-dialog__field">
					<label for="nldesign-deprecation-replacement"><?php p($l->t('Replacement token')); ?> <span class="thematiq-admin-dialog__optional"><?php p($l->t('(optional)')); ?></span></label>
					<input type="text" id="nldesign-deprecation-replacement" name="replacement">
				</div>
				<div class="thematiq-admin-dialog__field">
					<label for="nldesign-deprecation-date"><?php p($l->t('Gone from')); ?> <span class="thematiq-admin-dialog__optional"><?php p($l->t('(optional)')); ?></span></label>
					<input type="date" id="nldesign-deprecation-date" name="removalDate">
				</div>
				<div class="thematiq-admin-dialog__field">
					<label for="nldesign-deprecation-message"><?php p($l->t('Message')); ?> <span class="thematiq-admin-dialog__optional"><?php p($l->t('(optional)')); ?></span></label>
					<input type="text" id="nldesign-deprecation-message" name="message" maxlength="500" aria-describedby="nldesign-deprecation-message-hint">
					<span id="nldesign-deprecation-message-hint" class="thematiq-admin-dialog__hint"><?php p($l->t('At most 500 characters.')); ?></span>
				</div>
				<div class="thematiq-admin-dialog__notice thematiq-admin-dialog__notice--neutral">
					<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z"/></svg>
					<span><?php p($l->t('Deprecating never changes a value. Apps read the list via /apps/thematiq/api/token-deprecations and can warn their developers.')); ?></span>
				</div>
				<p class="nldesign-dialog-error thematiq-admin-dialog__error" role="alert"></p>
			</div>
			<div class="thematiq-admin-dialog__foot">
				<button type="button" class="thematiq-admin-dialog__button thematiq-admin-dialog__button--secondary nldesign-dialog-cancel"><?php p($l->t('Cancel')); ?></button>
				<button type="submit" class="thematiq-admin-dialog__button thematiq-admin-dialog__button--primary" data-thematiq-icon="check"><?php p($l->t('Save deprecation')); ?></button>
			</div>
		</form>
	</dialog>
	<?php // phpcs:enable Generic.Files.LineLength ?>

</div>
