<?php

/**
 * The settings page shows the declared environment and never writes it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/environment-marker/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Templates;

use PHPUnit\Framework\TestCase;

/**
 * Static guard on templates/settings/admin.php: the environment line sits
 * under the theming heading, shows the value or the occ command, and offers
 * no control that writes the value.
 */
class AdminEnvironmentLineTest extends TestCase {

	/**
	 * The environment line ships, read-only, under the section heading.
	 *
	 * @return void
	 */
	public function testTheEnvironmentLineIsReadOnly(): void {
		$template = (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');

		$start = strpos($template, 'id="nldesign-environment"');
		$this->assertNotFalse(condition: $start, message: 'The admin template must ship the environment line.');
		$this->assertGreaterThan(
			expected: strpos($template, '<h2>Thematiq</h2>'),
			actual: $start,
			message: 'The line sits under the theming heading.'
		);

		$end = strpos($template, '</div>', $start);
		$block = substr($template, $start, ($end - $start));
		$this->assertStringContainsString(needle: "\$_['environment']", haystack: $block);
		$this->assertStringContainsString(needle: "\$_['environmentCommand']", haystack: $block);
		$this->assertStringContainsString(needle: "'Environment: {environment}'", haystack: $block);
		$this->assertDoesNotMatchRegularExpression(
			pattern: '/<(input|select|textarea|button)\b/',
			string: $block,
			message: 'The page must not offer a control that writes the value.'
		);
	}//end testTheEnvironmentLineIsReadOnly()

	/**
	 * No heading row of its own: the environment chip sits on the version card,
	 * with the rows TqTheming draws.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 *
	 * @return void
	 */
	public function testTheEnvironmentChipSitsOnTheVersionCard(): void {
		$template = (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');

		$this->assertStringNotContainsString(needle: 'nldesign-settings-header', haystack: $template);
		$this->assertStringNotContainsString(needle: '<h2>Thematiq</h2>', haystack: $template);
		$start = strpos($template, '<section class="thematiq-card thematiq-version-card"');
		$this->assertNotFalse(condition: $start);
		$card = substr($template, $start, (strpos($template, '</section>', $start) - $start));
		$this->assertStringContainsString(needle: 'id="nldesign-environment"', haystack: $card);
		$this->assertStringContainsString(needle: 'class="nldesign-environment__chip"', haystack: $card);
		foreach (["'Version information'", "'Configured version'", "'Nextcloud'", "'First-time setup'", "'Support'"] as $row) {
			$this->assertStringContainsString(needle: $row, haystack: $card, message: 'TqTheming draws the row ' . $row . '.');
		}
	}//end testTheEnvironmentChipSitsOnTheVersionCard()

	/**
	 * The picker and its actions sit in the Active token set card, with the board's words.
	 *
	 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
	 *
	 * @return void
	 */
	public function testThePickerIsTheActiveTokenSetCard(): void {
		$template = (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');

		$start = strpos($template, '<section class="nldesign-token-set-selector thematiq-card"');
		$this->assertNotFalse(condition: $start);
		$card = substr($template, $start, (strpos($template, '</section>', $start) - $start));
		foreach (['Active token set', 'Token set', 'Back to the Nextcloud theme', 'Open token set', 'Download token overview'] as $words) {
			$this->assertStringContainsString(needle: "\$l->t('" . $words . "')", haystack: $card);
		}

		$ids = [
			'nldesign-token-set-select',
			'nldesign-reset-theme-btn',
			'nldesign-figma-format',
			'nldesign-dtcg-download',
			'nldesign-token-reference-link',
		];
		foreach ($ids as $id) {
			$this->assertStringContainsString(needle: 'id="' . $id . '"', haystack: $card);
		}
	}//end testThePickerIsTheActiveTokenSetCard()

	/**
	 * The Layout card sits on the Layout tab; Website: lettering and Dark variant
	 * on the Lettering and dark variant tab; the options inside keep their ids.
	 *
	 * @spec openspec/specs/admin-settings/spec.md
	 *
	 * @return void
	 */
	public function testLayoutAndLetteringCardsSitOnTheirTabs(): void {
		$template = (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');

		$tabs = [
			'layout' => [
				'thematiq-layout-title',
				'thematiq-workplace-layout',
				'nldesign-hide-slogan',
				'nldesign-show-menu-labels',
			],
			'typography' => ['thematiq-lettering-title', 'thematiq-dark-title', 'nldesign-dark-variants'],
		];
		foreach ($tabs as $tab => $ids) {
			$start = strpos($template, 'data-thematiq-tab="' . $tab . '"');
			$this->assertNotFalse(condition: $start, message: "tab $tab");
			$block = substr($template, $start, (strpos($template, 'phpcs:enable', $start) - $start));
			foreach ($ids as $id) {
				$this->assertStringContainsString(needle: 'id="' . $id . '"', haystack: $block);
			}
		}
	}//end testLayoutAndLetteringCardsSitOnTheirTabs()
}//end class
