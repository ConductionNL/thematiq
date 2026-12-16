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
				$selector = trim($selector);
				$this->assertTrue(
					condition: str_contains($selector, '.message-main__text')
						|| str_contains($selector, '.files-list__row-head ')
						|| str_ends_with($selector, '> .app-navigation-entry--pinned')
						|| str_starts_with($selector, '#app-sidebar-vue#app-sidebar-vue'),
					message: 'Selector outside the allowed scopes: ' . $selector
				);
			}
		}
	}

	/**
	 * A sidebar tab that draws an icon over its label grows with both, and its
	 * bottom padding keeps the library's 4px active bar below the label (T1).
	 *
	 * @return void
	 */
	public function testSidebarTabWithIconGrowsWithItsContent(): void {
		$css = $this->css();
		$selector = "#app-sidebar-vue#app-sidebar-vue\n\t.app-sidebar-tabs__nav\n\t> .app-sidebar-tabs__tab:has(> [class*='sidebarTabsButton__icon'])";
		$this->assertStringContainsString(needle: $selector, haystack: $css);
		$rule = substr($css, strpos($css, $selector));
		$rule = substr($rule, 0, strpos($rule, '}'));
		$this->assertStringContainsString(needle: 'height: auto !important', haystack: $rule);
		$this->assertStringContainsString(needle: 'padding: 4px 12px 10px !important', haystack: $rule);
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
