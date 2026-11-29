<?php

/**
 * Tests for the page header of the Theming page.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Settings\PageHeader;
use PHPUnit\Framework\TestCase;

/**
 * The header is its own block in the Theming section, before Nextcloud's form.
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */
class PageHeaderTest extends TestCase {

	/**
	 * The header.
	 *
	 * @return PageHeader The header.
	 */
	private function header(): PageHeader {
		return new PageHeader();
	}//end header()

	/**
	 * It sits in the Theming section before Nextcloud's own form (priority 5).
	 *
	 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 *
	 * @return void
	 */
	public function testComesFirstInTheThemingSection(): void {
		$header = $this->header();

		$this->assertSame(expected: 'theming', actual: $header->getSection());
		$this->assertLessThan(expected: 5, actual: $header->getPriority());
	}//end testComesFirstInTheThemingSection()

	/**
	 * It renders its own template.
	 *
	 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 *
	 * @return void
	 */
	public function testRendersTheHeaderTemplate(): void {
		$form = $this->header()->getForm();

		$this->assertSame(expected: Application::APP_ID, actual: $form->getApp());
		$this->assertSame(expected: 'settings/page-header', actual: $form->getTemplateName());
	}//end testRendersTheHeaderTemplate()

	/**
	 * The template keeps the ids js/admin.js binds and carries the board's words.
	 *
	 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 *
	 * @return void
	 */
	public function testTemplateKeepsTheActionIds(): void {
		$template = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');

		$this->assertStringContainsString(needle: 'id="nldesign-doc-link"', haystack: $template);
		$this->assertStringContainsString(needle: 'Admin::DEFAULT_DOCUMENTATION_URL', haystack: $template);
		$this->assertStringContainsString(needle: "'Themes and appearance'", haystack: $template);
		$this->assertStringContainsString(needle: 'aria-current="page"', haystack: $template);
	}//end testTemplateKeepsTheActionIds()

	/**
	 * The head carries Documentation only: Preview in my session sits in General's row
	 * under the head, and a panel's actions go to the row under the strip.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 *
	 * @return void
	 */
	public function testHeadCarriesNoPageLocalActions(): void {
		$header = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');
		$admin = (string)file_get_contents(__DIR__ . '/../../../templates/settings/admin.php');

		preg_match(pattern: '/<div class="thematiq-page-header__actions">(.*?)<\/div>/s', subject: $header, matches: $head);
		$this->assertStringContainsString(needle: 'id="nldesign-doc-link"', haystack: $head[1]);
		$this->assertStringNotContainsString(needle: '<button', haystack: $head[1]);
		$this->assertStringContainsString(needle: 'id="thematiq-tab-actions"', haystack: $header);

		$general = strpos(haystack: $admin, needle: 'id="thematiq-tab-general"');
		$row = strpos(haystack: $admin, needle: 'id="thematiq-general-actions"');
		$preview = strpos(haystack: $admin, needle: 'id="nldesign-preview-btn"');
		$version = strpos(haystack: $admin, needle: 'id="thematiq-version-card"');
		$this->assertNotFalse(condition: $row);
		$this->assertTrue(condition: $general < $row && $row < $preview && $preview < $version);
	}//end testHeadCarriesNoPageLocalActions()

	/**
	 * Every tab's aria-controls names an element of the page: its own cards, its landing
	 * panel, or core's theming form.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 *
	 * @return void
	 */
	public function testEveryTabControlsAnElementThatExists(): void {
		$header = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');
		$admin = (string)file_get_contents(__DIR__ . '/../../../templates/settings/admin.php');

		preg_match(pattern: '/\$thematiqTabs = \[(.*?)\];/s', subject: $header, matches: $tabs);
		preg_match_all(pattern: "/'([a-z]+)' => \\\$l->t/", subject: $tabs[1], matches: $ids);
		preg_match(pattern: '/\$thematiqTabPanel = \[(.*?)\]\[/s', subject: $header, matches: $map);
		preg_match_all(pattern: "/'([a-z]+)' => '([a-z-]+)'/", subject: $map[1], matches: $pairs);
		$controls = array_combine(keys: $pairs[1], values: $pairs[2]);

		$this->assertCount(expectedCount: 8, haystack: $ids[1]);
		foreach ($ids[1] as $id) {
			$target = ($controls[$id] ?? 'thematiq-tab-' . $id);
			if ($target === 'settings-admin-theming') {
				continue;
			}

			$this->assertStringContainsString(needle: 'id="' . $target . '"', haystack: $admin, message: $id);
		}
	}//end testEveryTabControlsAnElementThatExists()

	/**
	 * The breadcrumb and the status line share one row, with the middle dot
	 * between them that every panel board draws.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
	 *
	 * @return void
	 */
	public function testBreadcrumbAndStatusShareOneRow(): void {
		$template = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');

		$meta = strpos(haystack: $template, needle: 'class="thematiq-page-header__meta"');
		$crumbs = strpos(haystack: $template, needle: 'class="thematiq-page-header__crumbs"');
		$dot = strpos(haystack: $template, needle: 'class="thematiq-page-header__dot" aria-hidden="true">&middot;');
		$intro = strpos(haystack: $template, needle: 'class="thematiq-page-header__intro"');

		$this->assertNotFalse(condition: $meta);
		$this->assertNotFalse(condition: $dot);
		$this->assertTrue(condition: $meta < $crumbs && $crumbs < $dot && $dot < $intro);
	}//end testBreadcrumbAndStatusShareOneRow()

	/**
	 * Under the header the tab strip: the eight tabs of TqBeheerKop in order,
	 * General open on arrival, each naming the panel it controls; no More
	 * settings tab and no buildiq square.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 * @spec openspec/specs/admin-settings/spec.md
	 *
	 * @return void
	 */
	public function testTemplateDrawsTheTabStripAndNoBuildiqSquare(): void {
		$template = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');

		$this->assertStringContainsString(needle: 'class="thematiq-tabs" role="tablist"', haystack: $template);
		$at = 0;
		foreach (['general', 'nextcloud', 'sets', 'layout', 'typography', 'tokens', 'groups', 'log'] as $tab) {
			$found = strpos($template, "\t'$tab' => \$l->t(", $at);
			$this->assertNotFalse(condition: $found, message: "tab $tab in order");
			$at = (int)$found;
		}

		$this->assertStringNotContainsString(needle: "'more' => \$l->t(", haystack: $template);
		$this->assertStringNotContainsString(needle: "'appearance' => \$l->t(", haystack: $template);

		$this->assertStringContainsString(needle: "'settings-admin-theming'", haystack: $template);
		$this->assertStringNotContainsString(needle: 'thematiq-buildiq-edit', haystack: $template);
		$this->assertSame(expected: [], actual: $this->header()->getForm()->getParams());
	}//end testTemplateDrawsTheTabStripAndNoBuildiqSquare()

	/**
	 * Every panel of the page belongs to one tab's row under the strip, and
	 * each tab with a landing panel names one of its own.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 *
	 * @return void
	 */
	public function testEveryPanelBelongsToOneTab(): void {
		$header = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');
		$admin = (string)file_get_contents(__DIR__ . '/../../../templates/settings/admin.php');

		$rows = substr($header, (int)strpos($header, '$thematiqTabPanels = ['));
		preg_match_all('/data-thematiq-panel="([a-z-]+)"/', $admin, $panels);
		$this->assertNotEmpty(actual: $panels[1]);
		foreach (array_unique($panels[1]) as $panel) {
			$this->assertSame(
				expected: 1,
				actual: preg_match_all("/'$panel' => (\\\$l->t\\(|'')/", $rows),
				message: "panel $panel in exactly one tab row"
			);
		}

		$this->assertStringNotContainsString(needle: 'thematiq-tab-more', haystack: $admin);
		$this->assertStringNotContainsString(needle: 'nldesign-settings-header', haystack: $admin);
	}//end testEveryPanelBelongsToOneTab()
}//end class
