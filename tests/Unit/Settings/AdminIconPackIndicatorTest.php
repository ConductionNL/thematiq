<?php

/**
 * The read-only icon pack indicator on the settings page, rendered from the template itself.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/icon-packs/spec.md
 *
 * @category Tests
 * @package  OCA\Thematiq\Tests\Unit\Settings
 * @author   Conduction B.V. <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://conduction.nl
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use PHPUnit\Framework\TestCase;

/**
 * The indicator block of templates/settings/admin.php, rendered with the values
 * Admin::getForm() hands it (AdminInitialStateTest proves those values; the
 * DesignSystemServiceTest proves the pack list), so what the admin reads is checked.
 */
class AdminIconPackIndicatorTest extends TestCase {

	/**
	 * Render the indicator block of the settings template.
	 *
	 * @param array<int, string> $packs  The active icon packs.
	 * @param string             $source `design-system` or `override`.
	 *
	 * @return string The block's text, tags removed and whitespace folded.
	 */
	private function render(array $packs, string $source): string {
		$template = (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');
		$start = strpos($template, '<div class="nldesign-icon-pack-indicator"');
		$this->assertNotFalse(condition: $start, message: 'the template carries the indicator');
		$end = strpos($template, '</div>', $start);
		$block = substr($template, $start, ($end - $start + 6));
		$this->assertStringNotContainsString(needle: '<div', haystack: substr($block, 1), message: 'the block holds no nested div');

		// The template reads its parameters as $_, as Nextcloud's template engine hands them.
		// phpcs:ignore Squiz.NamingConventions.ValidVariableName.NotCamelCaps
		$render = static function (string $source, array $_, object $l): string {
			$p = static function (string $text): void {
				echo htmlspecialchars($text, ENT_QUOTES);
			};
			ob_start();
			eval('?>' . str_replace('p(', '$p(', $source));
			return (string)ob_get_clean();
		};
		$l = new class {
			/**
			 * Return the source text, as an English catalogue does.
			 *
			 * @param string $text The text.
			 *
			 * @return string
			 */
			public function t(string $text): string {
				return $text;
			}
		};

		$html = $render($block, ['activeIconPacks' => $packs, 'iconPackSource' => $source], $l);

		return trim((string)preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($html), ENT_QUOTES)));
	}//end render()

	/**
	 * The nldesign theme's packs, the design system as the source, and the core-icons note.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/icon-packs/spec.md#scenario-indicator-shows-the-design-system-pack
	 */
	public function testIndicatorShowsTheDesignSystemPack(): void {
		$text = $this->render(packs: ['rvo', 'open-gemeenten', 'den-haag'], source: 'design-system');

		$this->assertStringContainsString(needle: 'Active icon pack rvo, open-gemeenten, den-haag', haystack: $text);
		$this->assertStringContainsString(needle: 'Source: the active design system', haystack: $text);
		$this->assertStringNotContainsString(needle: 'Source: set by an administrator', haystack: $text);
		$this->assertStringContainsString(needle: "Nextcloud's own icons stay as they are", haystack: $text);
	}//end testIndicatorShowsTheDesignSystemPack()

	/**
	 * An appconfig override shows its pack and says an administrator set it.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/icon-packs/spec.md#scenario-indicator-shows-an-active-admin-override
	 */
	public function testIndicatorShowsAnActiveAdminOverride(): void {
		$text = $this->render(packs: ['dsfr'], source: 'override');

		$this->assertStringContainsString(needle: 'Active icon pack dsfr', haystack: $text);
		$this->assertStringContainsString(needle: 'Source: set by an administrator with occ config:app:set thematiq icon_pack', haystack: $text);
		$this->assertStringNotContainsString(needle: 'Source: the active design system', haystack: $text);
	}//end testIndicatorShowsAnActiveAdminOverride()
}//end class
