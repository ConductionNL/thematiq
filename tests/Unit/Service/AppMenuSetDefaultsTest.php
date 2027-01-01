<?php

/**
 * Tests for AppMenuSetDefaults: a token set's `menu` block between the shipped values and the administrator's.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-a-token-set-may-carry-apps-menu-defaults-req-tqsm-001
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuSetDefaults;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\DesignSystemService;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Over an in-memory app and user config and a stubbed manifest entry.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-a-token-set-may-carry-apps-menu-defaults-req-tqsm-001
 */
final class AppMenuSetDefaultsTest extends TestCase {

	/**
	 * The app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $app = ['token_set' => 'officeeu'];

	/**
	 * The user values, by user and key.
	 *
	 * @var array<string, array<string, string>>
	 */
	private array $user = [];

	/**
	 * The menu settings over the stores, with the active set's entry as given.
	 *
	 * @param array<string, mixed> $entry The set's manifest entry.
	 *
	 * @return AppMenuSettings
	 */
	private function settings(array $entry): AppMenuSettings {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->app[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $app, string $key, $value): void {
			$this->app[$key] = (string)$value;
		});
		$config->method('getUserValue')->willReturnCallback(
			fn (string $user, string $app, string $key, $default = '') => ($this->user[$user][$key] ?? $default)
		);
		$config->method('setUserValue')->willReturnCallback(function (string $user, string $app, string $key, $value): void {
			$this->user[$user][$key] = (string)$value;
		});
		$designSystem = $this->createMock(type: DesignSystemService::class);
		$designSystem->method('getTokenSetMeta')->willReturnMap([['officeeu', $entry], ['nextcloud', []]]);

		return new AppMenuSettings(config: $config, setDefaults: new AppMenuSetDefaults(config: $config, designSystem: $designSystem));
	}//end settings()

	/**
	 * Scenario: with no administrator value, the menu uses the set's pins and switches.
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-sets-pins-apply-where-the-administrator-set-none
	 */
	public function testTheSetsValuesApplyWhereTheAdministratorSetNone(): void {
		$settings = $this->settings(entry: ['menu' => ['pinned' => ['launchpad', 'files'], 'topBarTitles' => true]]);

		$effective = $settings->effective(userId: null);

		$this->assertSame(expected: ['launchpad', 'files'], actual: $effective['pinned']);
		$this->assertTrue(condition: $effective['topBarTitles']);
		$this->assertSame(expected: AppMenuSettings::DEFAULTS['columns'], actual: $effective['columns']);
	}//end testTheSetsValuesApplyWhereTheAdministratorSetNone()

	/**
	 * Scenario: the administrator's value wins over the set's.
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-administrator-wins-over-the-set
	 */
	public function testTheAdministratorsValueWinsOverTheSets(): void {
		$settings = $this->settings(entry: ['menu' => ['pinned' => ['launchpad', 'files'], 'topBarTitles' => true]]);
		$settings->saveDefaults(values: ['pinned' => ['deck'], 'topBarTitles' => false], known: ['deck', 'files', 'launchpad']);

		$effective = $settings->effective(userId: null);

		$this->assertSame(expected: ['deck'], actual: $effective['pinned']);
		$this->assertFalse(condition: $effective['topBarTitles']);
	}//end testTheAdministratorsValueWinsOverTheSets()

	/**
	 * Scenario: an unknown key or a value outside its rule is left out; the shipped value stands.
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-wrong-entry-falls-back-to-the-shipped-value
	 */
	public function testAWrongEntryFallsBackToTheShippedValue(): void {
		$settings = $this->settings(entry: ['menu' => ['columns' => 99, 'shape' => 'hexagon', 'nonsense' => true, 'tiles' => true]]);

		$base = $settings->base();

		$this->assertSame(expected: AppMenuSettings::DEFAULTS['columns'], actual: $base['columns']);
		$this->assertSame(expected: AppMenuSettings::DEFAULTS['shape'], actual: $base['shape']);
		$this->assertArrayNotHasKey(key: 'nonsense', array: $base);
		$this->assertTrue(condition: $base['tiles']);
	}//end testAWrongEntryFallsBackToTheShippedValue()

	/**
	 * Scenario: a set without a menu block, or another active set, changes nothing.
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-a-set-without-a-menu-block-changes-nothing
	 */
	public function testASetWithoutAMenuBlockKeepsTheShippedValues(): void {
		$this->assertSame(expected: AppMenuSettings::DEFAULTS, actual: $this->settings(entry: [])->base());

		$this->app['token_set'] = 'nextcloud';
		$this->assertSame(expected: AppMenuSettings::DEFAULTS, actual: $this->settings(entry: ['menu' => ['tiles' => true]])->base());
		$plain = new AppMenuSettings(config: $this->createMock(type: IConfig::class));
		$this->assertSame(expected: AppMenuSettings::DEFAULTS, actual: $plain->base());
	}//end testASetWithoutAMenuBlockKeepsTheShippedValues()

	/**
	 * Scenario: a person's own pins still win over the set's.
	 *
	 * @return void
	 */
	public function testAPersonsOwnPinsStillWin(): void {
		$settings = $this->settings(entry: ['menu' => ['pinned' => ['launchpad', 'files']]]);
		$this->user['alice'][AppMenuSettings::PREFIX . 'pinned'] = '["mail"]';

		$this->assertContains(needle: 'mail', haystack: $settings->effective(userId: 'alice')['pinned']);
	}//end testAPersonsOwnPinsStillWin()

	/**
	 * Scenario: the shipped Office EU and Conduction sets carry their pins, each within the pin limit.
	 *
	 * @return void
	 */
	public function testTheShippedSetsCarryTheirPins(): void {
		$sets = json_decode(json: (string)file_get_contents(filename: __DIR__ . '/../../../token-sets.json'), associative: true);
		$byId = array_column(array: $sets, column_key: null, index_key: 'id');

		$this->assertSame(expected: ['launchpad', 'files', 'office', 'calendar', 'mail'], actual: $byId['officeeu']['menu']['pinned']);
		$this->assertSame(expected: ['launchpad', 'files', 'dossiq', 'pipelinq', 'calendar'], actual: $byId['conduction-new']['menu']['pinned']);
		foreach (['officeeu', 'conduction-new'] as $id) {
			$this->assertLessThanOrEqual(maximum: AppMenuSettings::MAX_PINNED, actual: count($byId[$id]['menu']['pinned']));
			$this->assertTrue(condition: $byId[$id]['menu']['topBarTitles']);
		}
	}//end testTheShippedSetsCarryTheirPins()
}//end class
