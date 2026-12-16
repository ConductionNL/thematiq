<?php

/**
 * Guards css/rich-text-contrast.css, the Talk chat bubble text contract.
 *
 * @category Test
 * @package  Thematiq
 * @author   Conduction B.V. <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use OCA\Thematiq\Service\TokenSetLayers;
use PHPUnit\Framework\TestCase;

/**
 * Talk paints chat text with --color-text-light, which our token sets use for
 * white-on-dark. The layer must paint bubble text with a colour meant for the
 * light bubble, reach lists, quotes and links through the rich-text wrapper,
 * and stay scoped so avatars and status bubbles keep --color-text-light.
 *
 * @category Test
 * @package  Thematiq
 * @author   Conduction B.V. <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 */
class RichTextContrastCssTest extends TestCase {

	/**
	 * Read the stylesheet without its comments.
	 *
	 * @return string
	 */
	private function css(): string {
		$raw = (string)file_get_contents(dirname(__DIR__, 2) . '/css/rich-text-contrast.css');
		return (string)preg_replace('#/\*.*?\*/#s', '', $raw);
	}

	/**
	 * The bubble text, its lists and quotes are painted with readable colours.
	 *
	 * @return void
	 */
	public function testBubbleTextListsAndQuotesGetAReadableColour(): void {
		$css = $this->css();
		$this->assertStringContainsString(needle: '.message-main__text .rich-text--wrapper li', haystack: $css);
		$this->assertStringContainsString(needle: '.message-main__text .rich-text--wrapper blockquote', haystack: $css);
		$this->assertStringContainsString(needle: 'color: var(--color-main-text)', haystack: $css);
		$this->assertStringContainsString(needle: 'var(--color-primary-light-text', haystack: $css);
		$this->assertStringNotContainsString(needle: '--color-text-light', haystack: $css);
	}

	/**
	 * Every selector stays inside a chat message's text, inside the Files
	 * list header row (the sort button must fit the row), or on a pinned
	 * navigation entry.
	 *
	 * @return void
	 */
	public function testEverySelectorIsScopedToTheMessageText(): void {
		preg_match_all('/([^{}]+)\{/', $this->css(), $blocks);
		foreach ($blocks[1] as $block) {
			foreach (explode(',', $block) as $selector) {
				$selector = trim((string)preg_replace('/\s+/', ' ', $selector));
				$this->assertTrue(
					condition: str_contains($selector, '.message-main__text')
						|| str_contains($selector, '.files-list__row-head ')
						|| str_ends_with($selector, '> .app-navigation-entry--pinned')
						|| str_ends_with($selector, ' .app-settings:not(.app-settings--legacy)')
						|| $selector === '@media (prefers-color-scheme: dark)',
					message: 'Selector outside the allowed scopes: ' . $selector
				);
			}
		}
	}

	/**
	 * The sort button fills the header row instead of overflowing it.
	 *
	 * @return void
	 */
	public function testFilesSortButtonFitsTheHeaderRow(): void {
		$css = $this->css();
		$this->assertStringContainsString(needle: '.files-list__row-head .files-list__column-sort-button', haystack: $css);
		$this->assertStringContainsString(needle: 'padding-block: 0', haystack: $css);
	}

	/**
	 * A pinned navigation entry sticks to the bottom of the scrolling list on
	 * the navigation's own surface, so an overflowing list never hides it.
	 *
	 * @return void
	 */
	public function testPinnedNavigationEntryStaysInView(): void {
		$css = $this->css();
		$this->assertStringContainsString(needle: '#app-navigation-vue .app-navigation__list > .app-navigation-entry--pinned', haystack: $css);
		$this->assertStringContainsString(needle: 'position: sticky', haystack: $css);
		$this->assertStringContainsString(needle: 'bottom: 0', haystack: $css);
		$this->assertStringContainsString(needle: 'var(--color-main-background-blur', haystack: $css);
	}

	/**
	 * A settings dialog keeps one ground in dark mode: the navigation tint
	 * follows the content's background, in both dark-mode selectors.
	 *
	 * @return void
	 */
	public function testSettingsDialogKeepsOneGroundInDarkMode(): void {
		$css = (string)preg_replace('#\s+#', ' ', $this->css());
		$this->assertStringContainsString(needle: "body[data-themes*='dark'] .app-settings:not(.app-settings--legacy) {", haystack: $css);
		$media = "body:not([data-theme-light]):not([data-themes*='light']) .app-settings:not(.app-settings--legacy) {";
		$this->assertStringContainsString(needle: $media, haystack: $css);
		$this->assertSame(expected: 2, actual: substr_count($css, '--nav-tint: var(--color-main-background);'));
		$this->assertSame(expected: 2, actual: substr_count($css, '--nav-tint-strong: var(--color-background-hover);'));
	}

	/**
	 * The file ships as a contrast layer.
	 *
	 * @return void
	 */
	public function testTheLayerIsRegistered(): void {
		$source = (string)file_get_contents(dirname(__DIR__, 2) . '/lib/Service/TokenSetLayers.php');
		$this->assertStringContainsString(needle: "'file' => 'rich-text-contrast'", haystack: $source);
		$this->assertTrue(condition: class_exists(TokenSetLayers::class));
	}
}
