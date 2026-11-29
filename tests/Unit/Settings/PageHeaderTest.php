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

		$this->assertStringContainsString(needle: 'id="nldesign-preview-btn"', haystack: $template);
		$this->assertStringContainsString(needle: 'id="nldesign-doc-link"', haystack: $template);
		$this->assertStringContainsString(needle: 'Admin::DEFAULT_DOCUMENTATION_URL', haystack: $template);
		$this->assertStringContainsString(needle: "'Themes and appearance'", haystack: $template);
		$this->assertStringContainsString(needle: 'aria-current="page"', haystack: $template);
	}//end testTemplateKeepsTheActionIds()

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
	 * Under the header the tab strip: four tabs, General open on arrival, each
	 * naming the panel it controls; the header has no buildiq square.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 *
	 * @return void
	 */
	public function testTemplateDrawsTheTabStripAndNoBuildiqSquare(): void {
		$template = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');

		$this->assertStringContainsString(needle: 'class="thematiq-tabs" role="tablist"', haystack: $template);
		foreach (['general', 'nextcloud', 'appearance', 'more'] as $tab) {
			$this->assertStringContainsString(needle: "'$tab' => \$l->t(", haystack: $template);
		}

		$this->assertStringContainsString(needle: "'settings-admin-theming'", haystack: $template);
		$this->assertStringNotContainsString(needle: 'thematiq-buildiq-edit', haystack: $template);
		$this->assertSame(expected: [], actual: $this->header()->getForm()->getParams());
	}//end testTemplateDrawsTheTabStripAndNoBuildiqSquare()
}//end class
