<?php

/**
 * OpenProjectModules decides which OpenProject section the apps menu gets.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\OpenProjectModules;
use OCP\IConfig;
use OCP\IL10N;
use PHPUnit\Framework\TestCase;

/**
 * The address is cleaned before it reaches a link, and the module list falls back to the default.
 */
class OpenProjectModulesTest extends TestCase {

	/**
	 * The app config the class reads and writes, by key.
	 *
	 * @var array<string, string>
	 */
	private array $stored = [];

	/**
	 * The keys the class deleted from the app config.
	 *
	 * @var array<int, string>
	 */
	private array $deleted = [];

	/**
	 * Makes the class over an in-memory app config.
	 *
	 * @param array<string, string> $stored The app config at the start.
	 *
	 * @return OpenProjectModules
	 */
	private function modules(array $stored=[]): OpenProjectModules {
		$this->stored = $stored;
		$this->deleted = [];
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default=''): string => ($this->stored[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->stored[$key] = $value;
			}
		);
		$config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				$this->deleted[] = $key;
				unset($this->stored[$key]);
			}
		);

		return new OpenProjectModules(config: $config);
	}//end modules()

	/**
	 * A language that marks every label, so a test sees it was translated.
	 *
	 * @return IL10N
	 */
	private function language(): IL10N {
		$l = $this->createMock(type: IL10N::class);
		$l->method('t')->willReturnCallback(static fn (string $text): string => 'nl:' . $text);

		return $l;
	}//end language()

	/**
	 * Only an http or https address passes, and a trailing slash is dropped.
	 *
	 * @return void
	 */
	public function testNormalizeKeepsOnlyHttpAddressesWithoutTrailingSlash(): void {
		$modules = $this->modules();

		$this->assertSame(expected: 'https://op.example.org', actual: $modules->normalize(value: '  https://op.example.org//  '));
		$this->assertSame(expected: 'HTTP://op.example.org/sub', actual: $modules->normalize(value: 'HTTP://op.example.org/sub/'));
		$this->assertNull(actual: $modules->normalize(value: 'javascript:alert(1)'));
		$this->assertNull(actual: $modules->normalize(value: 'ftp://op.example.org'));
		$this->assertNull(actual: $modules->normalize(value: 'https://op.example.org/a b'));
		$this->assertNull(actual: $modules->normalize(value: 'https://op.example.org/"onmouseover="x'));
		$this->assertNull(actual: $modules->normalize(value: ''));
	}//end testNormalizeKeepsOnlyHttpAddressesWithoutTrailingSlash()

	/**
	 * Known keys keep their order, unknown ones and repeats drop out, the list is capped.
	 *
	 * @return void
	 */
	public function testWantedKeepsKnownKeysInOrderWithoutRepeats(): void {
		$modules = $this->modules();

		$this->assertSame(expected: ['boards', 'gantt', 'news'], actual: $modules->wanted(value: 'Boards, gantt|nope  boards news'));
		$all = implode(',', array_keys(OpenProjectModules::MODULES));
		$this->assertCount(expectedCount: OpenProjectModules::MAX, haystack: $modules->wanted(value: $all . ',boards'));
	}//end testWantedKeepsKnownKeysInOrderWithoutRepeats()

	/**
	 * Nothing usable falls back to the plugin's default row.
	 *
	 * @return void
	 */
	public function testWantedFallsBackToTheDefaultRow(): void {
		$modules = $this->modules();

		$this->assertSame(expected: OpenProjectModules::DEFAULT, actual: $modules->wanted(value: ''));
		$this->assertSame(expected: OpenProjectModules::DEFAULT, actual: $modules->wanted(value: 'nope, other'));
	}//end testWantedFallsBackToTheDefaultRow()

	/**
	 * Without a usable address there is no section.
	 *
	 * @return void
	 */
	public function testSectionIsNullWithoutAUsableAddress(): void {
		$this->assertNull(actual: $this->modules()->section(l: $this->language()));
		$this->assertNull(actual: $this->modules(stored: [OpenProjectModules::URL_KEY => 'javascript:x'])->section(l: $this->language()));
	}//end testSectionIsNullWithoutAUsableAddress()

	/**
	 * The section lists the chosen modules with a translated label, an address and an icon.
	 *
	 * @return void
	 */
	public function testSectionListsTheChosenModules(): void {
		$modules = $this->modules(
			stored: [
				OpenProjectModules::URL_KEY => 'https://op.example.org/',
				OpenProjectModules::MODULES_KEY => 'gantt,calendar_view',
			]);

		$section = $modules->section(l: $this->language());

		$this->assertSame(expected: 'OpenProject', actual: $section['title']);
		$this->assertSame(expected: 'https://op.example.org', actual: $section['url']);
		$this->assertSame(
			expected: [
				[
					'key' => 'gantt',
					'label' => 'nl:Gantt charts',
					'url' => 'https://op.example.org/gantt',
					'icon' => OpenProjectModules::MODULES['gantt']['icon'],
				],
				[
					'key' => 'calendar_view',
					'label' => 'nl:Calendars',
					'url' => 'https://op.example.org/calendars',
					'icon' => OpenProjectModules::MODULES['calendar_view']['icon'],
				],
			],
			actual: $section['modules']);
	}//end testSectionListsTheChosenModules()

	/**
	 * Saving a valid address stores it normalised, and the modules when given.
	 *
	 * @return void
	 */
	public function testSaveStoresTheNormalisedAddressAndModules(): void {
		$modules = $this->modules();

		$this->assertTrue(condition: $modules->save(url: 'https://op.example.org/', modules: 'news, bogus, boards'));
		$this->assertSame(expected: 'https://op.example.org', actual: $this->stored[OpenProjectModules::URL_KEY]);
		$this->assertSame(expected: 'news,boards', actual: $this->stored[OpenProjectModules::MODULES_KEY]);
		$this->assertSame(
			expected: ['url' => 'https://op.example.org', 'modules' => ['news', 'boards'], 'available' => array_keys(OpenProjectModules::MODULES)],
			actual: $modules->stored());
	}//end testSaveStoresTheNormalisedAddressAndModules()

	/**
	 * An address that is not http or https saves nothing at all.
	 *
	 * @return void
	 */
	public function testSaveRefusesAnAddressThatIsNotHttp(): void {
		$modules = $this->modules(stored: [OpenProjectModules::URL_KEY => 'https://old.example.org']);

		$this->assertFalse(condition: $modules->save(url: 'javascript:alert(1)', modules: 'news'));
		$this->assertSame(expected: [], actual: $this->deleted);
		$this->assertSame(expected: 'https://old.example.org', actual: $this->stored[OpenProjectModules::URL_KEY]);
		$this->assertArrayNotHasKey(key: OpenProjectModules::MODULES_KEY, array: $this->stored);
	}//end testSaveRefusesAnAddressThatIsNotHttp()

	/**
	 * An empty address removes the section and leaves the modules alone when none are given.
	 *
	 * @return void
	 */
	public function testSaveWithAnEmptyAddressRemovesTheSection(): void {
		$modules = $this->modules(
			stored: [
				OpenProjectModules::URL_KEY => 'https://old.example.org',
				OpenProjectModules::MODULES_KEY => 'news',
			]);

		$this->assertTrue(condition: $modules->save(url: '', modules: null));
		$this->assertSame(expected: [OpenProjectModules::URL_KEY], actual: $this->deleted);
		$this->assertNull(actual: $modules->section(l: $this->language()));
		$this->assertSame(expected: 'news', actual: $this->stored[OpenProjectModules::MODULES_KEY]);
	}//end testSaveWithAnEmptyAddressRemovesTheSection()
}//end class
