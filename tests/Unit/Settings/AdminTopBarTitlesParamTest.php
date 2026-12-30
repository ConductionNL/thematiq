<?php

/**
 * Unit test for the top bar titles switch's state on the admin page.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\EmailThemingService;
use OCA\Thematiq\Service\PlaygroundStateService;
use OCA\Thematiq\Service\ThemePreviewService;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Settings\Admin;
use OCA\Thematiq\Settings\AdminFormServices;
use OCA\Thematiq\Settings\AdminPageState;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUserSession;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * The admin form hands the template `showMenuLabels` from the stored
 * `menu.topBarTitles`, which the template turns into the switch's checked
 * state (AdminLoginAndMenuSwitchesTest::testTheTopBarTitlesSwitchFollowsItsSetting).
 */
class AdminTopBarTitlesParamTest extends TestCase {

	/**
	 * Stored values and the state the switch is rendered with.
	 *
	 * @return array<string, array{0: array<string, string>, 1: bool}>
	 */
	public static function storedProvider(): array {
		return [
			'stored true' => [['menu.topBarTitles' => 'true'], true],
			'stored false' => [['menu.topBarTitles' => 'false'], false],
			'nothing stored' => [[], false],
			'only the former value, on' => [['show_menu_labels' => '1'], true],
			'stored false wins over the former value' => [['menu.topBarTitles' => 'false', 'show_menu_labels' => '1'], false],
		];
	}//end storedProvider()

	/**
	 * The switch is rendered checked exactly when the stored setting is on.
	 *
	 * @param array<string, string> $values   The app values.
	 * @param bool                  $expected The state of the switch.
	 *
	 * @spec openspec/specs/menu-labels/spec.md#scenario-checkbox-reflects-current-state-on-load
	 *
	 * @return void
	 */
	#[DataProvider('storedProvider')]
	public function testTheSwitchStateComesFromTheStoredSetting(array $values, bool $expected): void {
		$config = $this->createStub(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, $default = '') => ($values[$key] ?? $default)
		);
		$config->method('getSystemValueString')->willReturnCallback(
			static fn (string $key, string $default = '') => $default
		);

		$tokenSets = $this->createStub(type: TokenSetService::class);
		$tokenSets->method('getAvailableTokenSets')->willReturn([['id' => 'nextcloud', 'name' => 'Nextcloud', 'design_system' => 'nldesign']]);
		$tokenSets->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$email = $this->createStub(type: EmailThemingService::class);
		$email->method('getState')->willReturn(['state' => 'disabled']);
		$email->method('getFooterConfig')->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);
		$designSystems = $this->createStub(type: DesignSystemService::class);
		$designSystems->method('resolveActiveIconPacks')->willReturn([]);
		$designSystems->method('getDesignSystems')->willReturn([]);
		$playground = $this->createStub(type: PlaygroundStateService::class);
		$playground->method('getInitialState')->willReturn([]);

		$admin = new Admin(
			config: $config,
			userSession: $this->createStub(type: IUserSession::class),
			services: new AdminFormServices(
				tokenSets: $tokenSets,
				emailTheming: $email,
				previews: $this->createStub(type: ThemePreviewService::class),
				designSystems: $designSystems
			),
			page: new AdminPageState(
				initialState: $this->createStub(type: IInitialState::class),
				request: $this->createStub(type: IRequest::class),
				playground: $playground
			)
		);

		$this->assertSame(expected: $expected, actual: $admin->getForm()->getParams()['showMenuLabels']);
	}//end testTheSwitchStateComesFromTheStoredSetting()
}//end class
