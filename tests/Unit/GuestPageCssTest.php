<?php

/**
 * Guards the guest-page contract in conduction-new.css and workplace-login.css.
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
 * The sign-in hero belongs to the page with the login box; any other guest
 * page (an error, an expired share link) is a centred card without it.
 *
 * @category Test
 * @package  Thematiq
 * @author   Conduction B.V. <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 */
class GuestPageCssTest extends TestCase {

	/**
	 * Read a stylesheet without its comments.
	 *
	 * @param string $file The path under css/.
	 *
	 * @return string
	 */
	private function css(string $file): string {
		$raw = (string)file_get_contents(dirname(__DIR__, 2) . '/css/' . $file);
		return (string)preg_replace('#/\*.*?\*/#s', '', $raw);
	}

	/**
	 * The hero is switched off on a guest page without a login box.
	 *
	 * @return void
	 */
	public function testHeroIsOffOnPagesWithoutALoginBox(): void {
		$css = $this->css(file: 'token-overrides/conduction-new.css');
		$this->assertStringContainsString(needle: ':root body#body-login:not(:has(.login-box))::before', haystack: $css);
		$this->assertStringContainsString(needle: ':root body#body-login:not(:has(.login-box))::after', haystack: $css);
		$this->assertStringContainsString(needle: ':root body#body-login:not(:has(.login-box)) .wrapper::before', haystack: $css);
	}

	/**
	 * The sign-in panel is a solid layer and the form column does not rely on
	 * padding the NL Design sheet zeroes.
	 *
	 * @return void
	 */
	public function testSignInPanelIsSolidAndColumnIsNamedAsWidth(): void {
		$css = $this->css(file: 'token-overrides/conduction-new.css');
		$this->assertMatchesRegularExpression(pattern: '/body#body-login::before \{[^}]*opacity: 1;/s', string: $css);
		$this->assertStringContainsString(needle: 'width: calc(100% - var(--thematiq-login-split)) !important', haystack: $css);
		$this->assertStringNotContainsString(needle: 'padding-inline-start: var(--thematiq-login-split)', haystack: $css);
	}

	/**
	 * The sign-in wordmark is named in the rule that uses it: a relative url()
	 * in a custom property resolves against the sheet that reads it.
	 *
	 * @return void
	 */
	public function testWordmarkIsNamedInTheRuleThatDrawsIt(): void {
		$css = $this->css(file: 'token-overrides/conduction-new.css');
		$this->assertStringContainsString(needle: "background-image: url('../../img/logos/conduction-new-dark.svg') !important", haystack: $css);
	}

	/**
	 * The footer reads the plain-background text colour and its link is underlined
	 * (WCAG 1.4.1: a link inside a sentence is not told apart by colour alone).
	 *
	 * @return void
	 */
	public function testFooterReadsThePlainGroundAndUnderlinesItsLink(): void {
		$css = $this->css(file: 'workplace-login.css');
		$this->assertStringContainsString(needle: 'color: var(--color-background-plain-text, var(--color-main-text)) !important', haystack: $css);
		$this->assertMatchesRegularExpression(pattern: '/a\.entity-name \{\s*text-decoration: underline !important;/', string: $css);
	}

	/**
	 * In the dark, kvk's outlined sign-in label is lifted off the action magenta
	 * (#b8589c, 4.3:1 on #141414) towards the main text colour, for both the
	 * label token NL Design paints with and the button's own colour.
	 *
	 * @return void
	 */
	public function testKvkDarkSignInLabelIsLiftedOffTheActionColour(): void {
		$css   = $this->css(file: 'token-overrides/kvk.css');
		$mix   = 'color-mix\\(\\s*in srgb,\\s*var\\(--kvk-basis-color-action-1-color-default\\) 80%,\\s*var\\(--color-main-text\\)\\s*\\)';
		$block = '/@media \\(prefers-color-scheme: dark\\) \\{\\s*body#body-login[^{]*\\[data-login-form-submit\\]\\) \\{\\s*'
			.'--nldesign-component-button-primary-action-color: '.$mix.' !important;\\s*color: '.$mix.' !important;/s';
		$this->assertMatchesRegularExpression(pattern: $block, string: $css);
	}
}
