<?php

/**
 * Guards the dark Talk link and tab colours in css/workplace-apps/spreed.css.
 *
 * @category Test
 * @package  Thematiq
 * @author   Conduction B.V. <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * In the dark, Talk's links and settings navigation take Talk's own inks
 * through the two variables the set's `a` rules read, set on the links only so
 * headings (which read --nldesign-color-on-surface too) keep their colour, and
 * the selected sidebar tab text reads --tk-accent-text.
 *
 * @category Test
 * @package  Thematiq
 * @author   Conduction B.V. <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 */
class SpreedDarkLinkCssTest extends TestCase {

	/**
	 * Read the stylesheet without its comments.
	 *
	 * @return string
	 */
	private function css(): string {
		$raw = (string)file_get_contents(dirname(__DIR__, 2) . '/css/workplace-apps/spreed.css');
		return (string)preg_replace('#/\*.*?\*/#s', '', $raw);
	}

	/**
	 * Every block that sets --nldesign-color-on-surface to a Talk ink targets links only.
	 * Selectors in a list are one per line; commas inside :is() are not separators.
	 *
	 * @return void
	 */
	public function testOnSurfaceInkIsSetOnLinksOnly(): void {
		preg_match_all('/([^{}]+)\{([^{}]*--nldesign-color-on-surface:\s*var\(--tk-(?:link|ink)\)[^{}]*)\}/', $this->css(), $blocks);
		$this->assertCount(expectedCount: 4, haystack: $blocks[1]);
		foreach ($blocks[1] as $block) {
			foreach ((array)preg_split(pattern: '/,\s*\n/', subject: $block) as $selector) {
				$this->assertMatchesRegularExpression(
					pattern: '/\sa(\.[\w-]+)?$/',
					string: trim($selector),
					message: 'Not a link selector: ' . trim($selector)
				);
			}
		}
	}

	/**
	 * The selected tab text reads --tk-accent-text, which is lighter than the accent in the dark.
	 *
	 * @return void
	 */
	public function testSelectedTabTextReadsTheAccentTextToken(): void {
		$css = $this->css();
		$this->assertMatchesRegularExpression(
			pattern: '/_sidebarTabsButton_selected[^{]*\{\s*color: var\(--tk-accent-text\);/',
			string: $css
		);
		$this->assertSame(
			expected: 2,
			actual: preg_match_all(pattern: '/--tk-accent-text: var\(--c-cobalt-200, #b6c2dd\);/', subject: $css)
		);
		$this->assertStringContainsString(needle: '--tk-accent-text: var(--tk-accent);', haystack: $css);
	}
}
