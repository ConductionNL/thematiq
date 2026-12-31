<?php

/**
 * Static guard for the "Show titles in the top bar" switch of the admin page.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Templates;

use OCA\Thematiq\Service\AppMenuTopBarTitles;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * The switch is drawn checked from the administrator's stored menu setting, reads as a
 * translated switch tied to its help text, and the old wording is gone from the page.
 */
class AdminTopBarTitlesSwitchTest extends TestCase {

	/**
	 * The admin template source.
	 *
	 * @return string The source.
	 */
	private function template(): string {
		return (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');
	}//end template()

	/**
	 * The switch's own input tag.
	 *
	 * @return string The tag, without the PHP that sets `checked`.
	 */
	private function input(): string {
		$found = preg_match('/<input type="checkbox"\s+name="nldesign-show-menu-labels"[^>]*?>/s', $this->template(), $match);
		$this->assertSame(expected: 1, actual: $found, message: 'The switch must ship in the admin template.');

		return $match[0];
	}//end input()

	/**
	 * Build the menu setting over an array-backed configuration.
	 *
	 * @param array<string, string> $values The stored app values.
	 *
	 * @return AppMenuTopBarTitles
	 */
	private function setting(array $values): AppMenuTopBarTitles {
		$config = $this->createStub(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, string $default = ''): string => ($values[$key] ?? $default)
		);

		return new AppMenuTopBarTitles(config: $config);
	}//end setting()

	/**
	 * A stored true makes the page pass `showMenuLabels` true, and the template checks the box only for exactly true.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-checkbox-reflects-enabled-state-show-menu-labels-checkbox
	 */
	public function testTheSwitchIsCheckedWhenTheSettingIsOn(): void {
		$this->assertTrue(condition: $this->setting(values: ['menu.topBarTitles' => 'true'])->isOn());
		$this->assertMatchesRegularExpression(
			pattern: '/<\?php if \(\$_\[\'showMenuLabels\'\] === true\): \?>checked<\?php endif; \?>/',
			string: $this->template()
		);
	}//end testTheSwitchIsCheckedWhenTheSettingIsOn()

	/**
	 * With nothing stored the page passes false, so the box is drawn without `checked`.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-checkbox-reflects-disabled-state-show-menu-labels-checkbox
	 */
	public function testTheSwitchIsNotCheckedWhenNothingIsStored(): void {
		$this->assertFalse(condition: $this->setting(values: [])->isOn());
		$this->assertStringNotContainsString(needle: ' checked', haystack: $this->input());
	}//end testTheSwitchIsNotCheckedWhenNothingIsStored()

	/**
	 * The switch reads "Show titles in the top bar" through the translator, has the switch role and its help text as description.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-checkbox-label-text-and-accessibility-show-menu-labels-checkbox
	 */
	public function testTheSwitchIsATranslatedSwitchTiedToItsHelpText(): void {
		$input = $this->input();
		$this->assertStringContainsString(needle: 'role="switch"', haystack: $input);
		$this->assertStringContainsString(needle: 'aria-describedby="nldesign-show-menu-labels-help"', haystack: $input);
		$this->assertStringContainsString(needle: 'id="nldesign-show-menu-labels-help"', haystack: $this->template());
		$this->assertMatchesRegularExpression(
			pattern: '/<label for="nldesign-show-menu-labels">\s*<\?php p\(\$l->t\(\'Show titles in the top bar\'\)\); \?>\s*<\/label>/',
			string: $this->template()
		);
	}//end testTheSwitchIsATranslatedSwitchTiedToItsHelpText()

	/**
	 * The former wording is on no admin page.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-checkbox-label-text-and-accessibility-show-menu-labels-checkbox
	 */
	public function testTheFormerWordingIsGone(): void {
		$this->assertStringNotContainsString(needle: 'Show text labels in app menu', haystack: $this->template());
	}//end testTheFormerWordingIsGone()
}//end class
