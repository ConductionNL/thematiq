<?php

/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * The page header of the Theming page as TqTheming draws it
 * (openspec/changes/admin-pages-as-the-tq-boards). The actions keep their ids:
 * js/admin.js binds them and points Documentation at the docs of the chosen
 * set's design system; Documentation is the head's one action. Under the header
 * the tab strip of the page and the row that holds the open tab's actions; an
 * admin page carries no buildiq square.
 *
 * @var \OCP\IL10N $l
 */

style('thematiq', 'admin-page');
?>
<section id="thematiq-page-header" class="thematiq-page-header" aria-labelledby="thematiq-page-title">
	<div class="thematiq-page-header__row">
		<!-- Every tab and panel draws this head alike: its own title, the breadcrumb to it and the
		     page's scope; General's on arrival, js/admin-panels.js the others. -->
		<h1 id="thematiq-page-title" class="thematiq-page-header__title">
			<?php p($l->t('General')); ?>
		</h1>
		<div class="thematiq-page-header__actions">
			<a href="<?php p(\OCA\Thematiq\Settings\Admin::DEFAULT_DOCUMENTATION_URL); ?>" id="nldesign-doc-link"
				class="thematiq-page-header__action button" target="_blank" rel="noopener noreferrer">
				<span class="thematiq-page-header__icon thematiq-page-header__icon--external" aria-hidden="true"></span>
				<?php p($l->t('Documentation')); ?>
				<span class="hidden-visually"><?php p($l->t('(opens in a new tab)')); ?></span>
			</a>
		</div>
	</div>
	<div class="thematiq-page-header__meta">
	<nav class="thematiq-page-header__crumbs" aria-label="<?php p($l->t('Breadcrumb')); ?>">
		<span><?php p($l->t('Administration settings')); ?></span>
		<span aria-hidden="true">/</span>
		<a href="#general"><?php p($l->t('Themes and appearance')); ?></a>
		<span aria-hidden="true">/</span>
		<span>Thematiq</span>
		<span aria-hidden="true">/</span>
		<span aria-current="page"><?php p($l->t('General')); ?></span>
	</nav>
	<span class="thematiq-page-header__dot" aria-hidden="true">&middot;</span>
	<p class="thematiq-page-header__intro"><?php p($l->t('applies to the whole organisation')); ?></p>
	</div>
</section>
<?php
// The tabs of the page (js/admin-tabs.js) as TqAdminHeader draws them: id => label, the first
// opens on arrival. Each id is the tab's URL fragment.
$thematiqTabs = [
	'general' => $l->t('General'),
	'nextcloud' => $l->t('Name, colour and logo'),
	'sets' => $l->t('Own sets and gallery'),
	'layout' => $l->t('Layout'),
	'typography' => $l->t('Lettering and dark variant'),
	'tokens' => $l->t('Components and tokens'),
	'groups' => $l->t('Groups and apps'),
	'log' => $l->t('Changes'),
];
// The panels each tab holds (js/admin-panels.js), by hash. The page draws no row
// of them: each panel opens from an entry on its tab's landing panel or cards (admin.php).
// `landing` is the panel a tab opens on when its own fragment is asked. A tab without one
// shows its own cards (templates/settings/admin.php).
$thematiqTabPanels = [
	'general' => ['landing' => '', 'panels' => ['set']],
	'sets' => ['landing' => 'own-sets', 'panels' => [
		'own-sets',
		'gallery',
		'switches',
		'bundle',
	]],
	'layout' => ['landing' => 'layout', 'panels' => [
		'layout',
		'environment',
		'assistant',
	]],
	'typography' => ['landing' => '', 'panels' => [
		'typography',
		'fonts',
		'dark',
		'contrast',
	]],
	'tokens' => ['landing' => 'components', 'panels' => [
		'components',
		'motion',
		'own-tokens',
		'css',
	]],
	'groups' => ['landing' => 'groups', 'panels' => [
		'groups',
		'brands',
		'email',
	]],
	'log' => ['landing' => 'log', 'panels' => ['log']],
];
?>
<div class="thematiq-tabs" role="tablist" id="thematiq-tabs" aria-label="<?php p($l->t('Parts of the theming settings')); ?>">
	<?php foreach ($thematiqTabs as $thematiqTabId => $thematiqTabLabel) { ?>
		<?php
		// General opens on arrival; Name, colour and logo controls Nextcloud's own form.
		$thematiqTabOpen = 'false';
		$thematiqTabIndex = '-1';
		$thematiqTabClass = 'thematiq-tabs__tab';
		if ($thematiqTabId === 'general') {
			$thematiqTabOpen = 'true';
			$thematiqTabIndex = '0';
			$thematiqTabClass .= ' thematiq-tabs__tab--active';
		}

		// A tab without cards of its own controls its landing panel (templates/settings/admin.php).
		$thematiqTabPanel = [
			'nextcloud' => 'settings-admin-theming',
			'sets' => 'nldesign-custom-token-sets',
			'tokens' => 'thematiq-panel-components',
			'groups' => 'nldesign-group-theming',
			'log' => 'thematiq-panel-log',
		][$thematiqTabId] ?? 'thematiq-tab-' . $thematiqTabId;
		?>
	<button type="button" role="tab" class="<?php p($thematiqTabClass); ?>"
		id="thematiq-tab-button-<?php p($thematiqTabId); ?>" data-thematiq-tab-button="<?php p($thematiqTabId); ?>"
		aria-controls="<?php p($thematiqTabPanel); ?>"
		aria-selected="<?php p($thematiqTabOpen); ?>"
		tabindex="<?php p($thematiqTabIndex); ?>"
		aria-label="<?php p($thematiqTabLabel); ?>"
		data-label="<?php p($thematiqTabLabel); ?>"><?php p($thematiqTabLabel); ?></button>
	<?php } ?>
</div>
<?php foreach ($thematiqTabPanels as $thematiqTabId => $thematiqTab) { ?>
<div data-thematiq-subtabs="<?php p($thematiqTabId); ?>" hidden>
	<?php foreach ($thematiqTab['panels'] as $thematiqPanel) { ?>
	<span id="thematiq-subtab-<?php p($thematiqPanel); ?>" data-thematiq-subtab="<?php p($thematiqPanel); ?>"
		<?php if ($thematiqPanel === $thematiqTab['landing']) { ?>data-thematiq-landing<?php } ?> hidden></span>
	<?php } ?>
</div>
<?php } ?>
<!-- The row under the strip: the open panel's lead line, with its pills, and its actions (js/admin-panels.js). -->
<div class="thematiq-action-row">
	<div class="thematiq-lead-line" id="thematiq-lead-line"></div>
	<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
</div>
