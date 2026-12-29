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
	 * list header row (the sort button must fit the row), on a pinned
	 * navigation entry, on one of the two muted pills on the dark fill, or on
	 * the generated avatar's initials, or on Talk's composer field.
	 *
	 * @return void
	 */
	public function testEverySelectorIsScopedToTheMessageText(): void {
		$pills = [
			'.scroller__content .messages-date .messages-date__text',
			'.user-bubble__content:not(.user-bubble__content--primary) .user-bubble__name',
			'.avatardiv .avatardiv__initials-wrapper .avatardiv__initials',
			'.avatardiv.contact-header-avatar__photo .avatardiv__initials-wrapper .avatardiv__initials',
			'.new-message-form .rich-contenteditable',
		];
		preg_match_all('/([^{}]+)\{/', $this->css(), $blocks);
		foreach ($blocks[1] as $block) {
			foreach (explode(',', $block) as $selector) {
				$selector = trim($selector);
				$allowed = str_contains($selector, '.message-main__text')
					|| str_contains($selector, '.message-main__info .date')
					|| str_contains($selector, '.files-list__row-head ')
					|| str_ends_with($selector, '> .app-navigation-entry--pinned')
					|| str_starts_with($selector, '.app-settings ')
					|| str_starts_with($selector, '#app-sidebar-vue#app-sidebar-vue')
					|| str_starts_with($selector, 'body#body-login#body-login')
					|| $selector === '@media (prefers-color-scheme: dark)'
					|| in_array(needle: $selector, haystack: $pills, strict: true);
				$this->assertTrue(condition: $allowed, message: 'Selector outside the allowed scopes: ' . $selector);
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
		$this->assertMatchesRegularExpression(pattern: '/var\(\s*--color-main-background-blur,/', string: $css);
	}

	/**
	 * Talk's day separator and a non-primary user bubble's name read the main
	 * text colour on their dark fill, and the primary bubble is left alone.
	 *
	 * @return void
	 */
	public function testMutedPillsOnTheDarkFillReadTheMainTextColour(): void {
		$css = $this->css();
		$this->assertMatchesRegularExpression(
			pattern: '/\.scroller__content \.messages-date \.messages-date__text,\s*'
				. '\.user-bubble__content:not\(\.user-bubble__content--primary\) \.user-bubble__name\s*'
				. '\{\s*color: var\(--color-main-text\);\s*\}/',
			string: $css
		);
		$this->assertStringNotContainsString(needle: '--color-text-maxcontrast', haystack: $css);
	}

	/**
	 * The message timestamp reads the bubble text colour, not the muted grey.
	 *
	 * @return void
	 */
	public function testMessageTimestampReadsTheBubbleTextColour(): void {
		$css = $this->css();
		$this->assertMatchesRegularExpression(
			pattern: '/\.message-main__info \.date\s*\{\s*color: var\(--color-main-text\);\s*\}/',
			string: $css
		);
		$this->assertMatchesRegularExpression(
			pattern: '/\.message--sided\.outgoing \.message-main__info \.date\s*\{\s*color: var\(--color-primary-light-text/',
			string: $css
		);
	}

	/**
	 * The app settings dialog is one surface and its title may break a long
	 * word instead of being clipped by the navigation column.
	 *
	 * @return void
	 */
	public function testAppSettingsDialogIsOneSurfaceWithAWrappingTitle(): void {
		$css = $this->css();
		$this->assertMatchesRegularExpression(
			pattern: '/\.app-settings \.modal-container\s*\{\s*background-color: var\(--color-main-background\) !important;/',
			string: $css
		);
		$this->assertMatchesRegularExpression(
			pattern: '/\.app-settings \.dialog__name\s*\{\s*overflow-wrap: anywhere;\s*hyphens: auto;/',
			string: $css
		);
	}

	/**
	 * Avatar initials read the main text colour in this shared file, which every
	 * design system loads; only the nldesign system, which paints the plate in
	 * the primary colour, gives them the primary-plate text colour, with a
	 * selector that outranks the shared rule but not the Contacts header rule.
	 *
	 * @return void
	 */
	public function testAvatarInitialsReadTheColourThatFitsTheirPlate(): void {
		$css = $this->css();
		$this->assertMatchesRegularExpression(
			pattern: '/(^|\})\s*\.avatardiv \.avatardiv__initials-wrapper \.avatardiv__initials\s*\{\s*color: var\(--color-main-text\) !important;/',
			string: $css
		);
		$this->assertStringNotContainsString(needle: '--nldesign-color-primary-text', haystack: $css);
		$this->assertMatchesRegularExpression(
			pattern: '/\.avatardiv\.contact-header-avatar__photo \.avatardiv__initials-wrapper \.avatardiv__initials'
				.'\s*\{\s*color: var\(--color-main-text\) !important;/',
			string: $css
		);

		$nldesign = (string)file_get_contents(dirname(__DIR__, 2) . '/css/systems/nldesign/element-overrides.css');
		$this->assertMatchesRegularExpression(
			pattern: '/\.avatardiv\.avatardiv \.avatardiv__initials-wrapper \.avatardiv__initials'
				.'\s*\{\s*color: var\(\s*--nldesign-component-avatar-initials-color,'
				.'\s*var\(--nldesign-color-primary-text, white\)\s*\) !important;/',
			string: $nldesign
		);
	}

	/**
	 * The composer's start offset clears the emoji button.
	 *
	 * @return void
	 */
	public function testComposerStartOffsetClearsTheEmojiButton(): void {
		$this->assertMatchesRegularExpression(
			pattern: '/\.new-message-form \.rich-contenteditable\s*\{\s*--contenteditable-inline-start-offset: max\(/',
			string: $this->css()
		);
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
