<?php

/**
 * Static guard for the hide-slogan checkbox and the "Show titles in the top bar" switch.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-hide-slogan-checkbox
 * @spec openspec/specs/admin-settings/spec.md#requirement-show-menu-labels-checkbox
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Templates;

use PHPUnit\Framework\TestCase;

/**
 * The state of each control comes from one template parameter, and each has a
 * translated label tied to its input. Whether the control looks right in a
 * browser is the Playwright suite's job; this guards the template source.
 */
class AdminLoginAndMenuSwitchesTest extends TestCase {

	/**
	 * The `<input ...>` tag of one control, as written in the admin template.
	 *
	 * @param string $id The input id.
	 *
	 * @return string The tag, through its PHP `checked` condition.
	 */
	private function inputTag(string $id): string {
		$template = (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');
		$found = preg_match('/<input type="checkbox"(?:(?!<input).)*?id="' . preg_quote($id, '/') . '"(?:(?!<input).)*?endif; \?>>/s', $template, $match);
		$this->assertSame(expected: 1, actual: $found, message: $id . ' must ship in the admin template.');

		return $match[0];
	}//end inputTag()

	/**
	 * The whole admin template.
	 *
	 * @return string The source.
	 */
	private function template(): string {
		return (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');
	}//end template()

	/**
	 * Hide slogan is checked exactly when the parameter is true, and styled as a Nextcloud checkbox.
	 *
	 * @return void
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-checkbox-reflects-current-state-on-load
	 */
	public function testTheHideSloganCheckboxFollowsItsSetting(): void {
		$tag = $this->inputTag(id: 'nldesign-hide-slogan');

		$this->assertStringContainsString(needle: 'class="checkbox"', haystack: $tag);
		$this->assertMatchesRegularExpression(
			pattern: "/<\?php if \(\\\$_\['hideSlogan'\] === true\): \?>checked<\?php endif; \?>/",
			string: $tag,
			message: 'Checked only while the setting is true, so false and absent render unchecked.'
		);
	}//end testTheHideSloganCheckboxFollowsItsSetting()

	/**
	 * The slogan label is the translated English text and points at its input.
	 *
	 * @return void
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-checkbox-label-is-localized
	 */
	public function testTheHideSloganLabelIsTranslatedAndAssociated(): void {
		$template = $this->template();

		$this->assertMatchesRegularExpression(
			pattern: '/<label for="nldesign-hide-slogan">\s*<\?php p\(\$l->t\(\'Hide the Nextcloud slogan on the login page\'\)\); \?>\s*<\/label>/',
			string: $template
		);
		$this->assertStringContainsString(needle: 'aria-describedby="nldesign-hide-slogan-help"', haystack: $template);
		$this->assertStringContainsString(needle: 'id="nldesign-hide-slogan-help"', haystack: $template);
	}//end testTheHideSloganLabelIsTranslatedAndAssociated()

	/**
	 * The top bar titles switch is checked exactly when the parameter is true, and is a switch.
	 *
	 * @spec openspec/specs/menu-labels/spec.md#scenario-checkbox-reflects-current-state-on-load
	 *
	 * @return void
	 */
	public function testTheTopBarTitlesSwitchFollowsItsSetting(): void {
		$tag = $this->inputTag(id: 'nldesign-show-menu-labels');

		$this->assertStringContainsString(needle: 'role="switch"', haystack: $tag);
		$this->assertStringContainsString(needle: 'data-menu-key="topBarTitles"', haystack: $tag);
		$this->assertMatchesRegularExpression(
			pattern: "/<\?php if \(\\\$_\['showMenuLabels'\] === true\): \?>checked<\?php endif; \?>/",
			string: $tag,
			message: 'Checked only while the setting is true, so an unstored value renders unchecked.'
		);
	}//end testTheTopBarTitlesSwitchFollowsItsSetting()

	/**
	 * The switch reads "Show titles in the top bar" through $l->t(), is a
	 * labelled switch, and points at its help text.
	 *
	 * @spec openspec/specs/menu-labels/spec.md#scenario-checkbox-label-is-localized-and-accessible
	 *
	 * @return void
	 */
	public function testTheTopBarTitlesLabelIsTranslatedAndAssociatedWithItsHelp(): void {
		$template = $this->template();
		$tag = $this->inputTag(id: 'nldesign-show-menu-labels');

		$this->assertMatchesRegularExpression(
			pattern: '/<label for="nldesign-show-menu-labels">\\s*<\\?php p\\(\\$l->t\\(\'Show titles in the top bar\'\\)\\); \\?>\\s*<\\/label>/',
			string: $template
		);
		$this->assertStringContainsString(needle: 'role="switch"', haystack: $tag);
		$this->assertStringContainsString(needle: 'aria-describedby="nldesign-show-menu-labels-help"', haystack: $tag);
		$this->assertMatchesRegularExpression(
			pattern: '/<p class="settings-hint" id="nldesign-show-menu-labels-help"><\\?php p\\(\\$l->t\\(\'[^\']+\'\\)\\); \\?><\\/p>/',
			string: $template,
			message: 'The help text exists and is translated too.'
		);
	}//end testTheTopBarTitlesLabelIsTranslatedAndAssociatedWithItsHelp()
}//end class
