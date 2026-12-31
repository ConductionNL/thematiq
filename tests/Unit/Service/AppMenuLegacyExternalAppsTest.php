<?php

/**
 * Tests for AppMenuLegacyExternalApps.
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
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-external-apps-of-the-admin-page-move-into-the-menu-settings
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuLegacyExternalApps;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\ExternalApps;
use OCA\Thematiq\Service\OpenProjectModules;
use OCP\IConfig;
use OCP\IL10N;
use PHPUnit\Framework\TestCase;

/**
 * Over an in-memory app config.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-external-apps-of-the-admin-page-move-into-the-menu-settings
 */
final class AppMenuLegacyExternalAppsTest extends TestCase {

	/**
	 * The app values.
	 *
	 * @var array<string, string>
	 */
	private array $app = [];

	/**
	 * The move over $app.
	 *
	 * @return AppMenuLegacyExternalApps
	 */
	private function legacy(): AppMenuLegacyExternalApps {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $a, string $key, $default = '') => ($this->app[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $a, string $key, $value): void {
			$this->app[$key] = (string)$value;
		});
		$config->method('deleteAppValue')->willReturnCallback(function (string $a, string $key): void {
			unset($this->app[$key]);
		});

		return new AppMenuLegacyExternalApps(
			config: $config,
			externalApps: new ExternalApps(config: $config, openProject: new OpenProjectModules(config: $config)),
			settings: new AppMenuSettings(config: $config)
		);
	}//end legacy()

	/**
	 * A language that returns the English text.
	 *
	 * @return IL10N
	 */
	private function english(): IL10N {
		$l10n = $this->createMock(type: IL10N::class);
		$l10n->method('t')->willReturnArgument(0);

		return $l10n;
	}//end english()

	/**
	 * Scenario: the demo's OpenProject modules and XWiki move with their title, payoff, address,
	 * icon and menu key, after an app already in the settings; the old values go; it runs once.
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-demos-openproject-and-xwiki-move
	 */
	public function testTheAdminPageAppsMoveOnceAndKeepTheirKeys(): void {
		$this->app = [
			'openproject_url' => 'http://localhost:8077',
			'external_apps' => '{"wiki":"http://localhost:8078"}',
			'menu.externalApps' => '[{"id":"intra","title":"Intranet","payoff":"","url":"https://intra.example.org",'
				. '"icon":{"library":"news"},"visible":true,"order":0}]',
		];

		$this->assertSame(expected: 5, actual: $this->legacy()->migrateOnce(l: $this->english()));
		$apps = json_decode($this->app['menu.externalApps'], true);
		$this->assertSame(
			expected: ['intra', 'openproject-work_packages', 'openproject-gantt', 'openproject-boards', 'openproject-meetings', 'wiki'],
			actual: array_column($apps, 'id')
		);
		$this->assertSame(
			expected: [
				'id' => 'wiki',
				'title' => 'XWiki',
				'payoff' => 'Knowledge base',
				'url' => 'http://localhost:8078',
				'icon' => ['library' => 'app-wiki'],
				'visible' => true,
				'order' => 5,
			],
			actual: $apps[5]
		);
		$this->assertSame(expected: ['library' => 'openproject-work-packages'], actual: $apps[1]['icon']);
		$this->assertSame(expected: ['menu.externalApps', AppMenuLegacyExternalApps::MARKER], actual: array_keys($this->app));

		$this->app['external_apps'] = '{"code":"https://code.example.org"}';
		$this->assertSame(expected: 0, actual: $this->legacy()->migrateOnce(l: $this->english()));
	}//end testTheAdminPageAppsMoveOnceAndKeepTheirKeys()

	/**
	 * An admin page app with no icon of its own in the library moves with the generic link icon.
	 *
	 * @return void
	 */
	public function testAnAppWithoutALibraryIconGetsTheLinkIcon(): void {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $a, string $key, $default = '') => ($this->app[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $a, string $key, $value): void {
			$this->app[$key] = (string)$value;
		});
		$external = $this->createMock(type: ExternalApps::class);
		$external->method('section')->willReturn(
			['apps' => [['key' => 'external-legacy', 'label' => 'Legacy', 'line' => 'Old', 'url' => 'https://legacy.example.org']]]
		);
		$legacy = new AppMenuLegacyExternalApps(config: $config, externalApps: $external, settings: new AppMenuSettings(config: $config));

		$this->assertSame(expected: 1, actual: $legacy->migrateOnce(l: $this->english()));
		$apps = json_decode($this->app['menu.externalApps'], true);
		$this->assertSame(expected: 'legacy', actual: $apps[0]['id']);
		$this->assertSame(expected: ['library' => 'link'], actual: $apps[0]['icon']);
	}//end testAnAppWithoutALibraryIconGetsTheLinkIcon()

	/**
	 * An admin page app whose id the menu settings already have is not moved again.
	 *
	 * @return void
	 */
	public function testAnAppTheSettingsAlreadyHaveIsNotMovedAgain(): void {
		$this->app = [
			'external_apps' => '{"wiki":"https://wiki.example.org","code":"https://code.example.org"}',
			'menu.externalApps' => '[{"id":"wiki","title":"Our wiki","payoff":"","url":"https://wiki.example.org",'
				. '"icon":{"library":"book"},"visible":false,"order":0}]',
		];

		$this->assertSame(expected: 1, actual: $this->legacy()->migrateOnce(l: $this->english()));
		$apps = json_decode($this->app['menu.externalApps'], true);
		$this->assertSame(expected: ['wiki', 'code'], actual: array_column($apps, 'id'));
		$this->assertSame(expected: ['Our wiki', false], actual: [$apps[0]['title'], $apps[0]['visible']]);
		$this->assertSame(expected: 1, actual: $apps[1]['order']);
		$this->assertArrayNotHasKey(key: 'external_apps', array: $this->app);
	}//end testAnAppTheSettingsAlreadyHaveIsNotMovedAgain()

	/**
	 * Without any admin page app nothing moves and the marker is still set.
	 *
	 * @return void
	 */
	public function testWithoutAdminPageAppsOnlyTheMarkerIsSet(): void {
		$this->assertSame(expected: 0, actual: $this->legacy()->migrateOnce(l: $this->english()));
		$this->assertSame(expected: [AppMenuLegacyExternalApps::MARKER => '1'], actual: $this->app);
	}//end testWithoutAdminPageAppsOnlyTheMarkerIsSet()
}//end class
