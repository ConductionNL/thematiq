<?php

/**
 * Tests for the refusals of AppMenuExternalApp.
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
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuExternalApp;
use OCA\Thematiq\Service\AppMenuExternalAppFields;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A list of external apps is refused as a whole when one part is not allowed.
 */
#[CoversClass(AppMenuExternalApp::class)]
#[UsesClass(AppMenuExternalAppFields::class)]
final class AppMenuExternalAppRefusalTest extends TestCase {

	/**
	 * A valid app.
	 *
	 * @return array<string, mixed> The app.
	 */
	private static function app(): array {
		return ['id' => 'wiki', 'title' => 'Wiki', 'url' => 'https://wiki.example.org', 'icon' => ['library' => 'shield']];
	}//end app()

	/**
	 * A valid list is kept.
	 *
	 * @return void
	 */
	public function testAValidListIsKept(): void {
		$clean = AppMenuExternalApp::cleanList(apps: [self::app()]);
		$this->assertSame(expected: 'wiki', actual: $clean[0]['id']);
		$this->assertSame(expected: ['library' => 'shield'], actual: $clean[0]['icon']);
	}//end testAValidListIsKept()

	/**
	 * A title and payoff may be a map of language to text; each language reads its own.
	 *
	 * @return void
	 */
	public function testATitleAndPayoffMayBeWordsPerLanguage(): void {
		$app = array_merge(
			self::app(),
			[
				'title' => ['nl' => 'Documentair systeem', 'en' => 'Records system'],
				'payoff' => ['nl' => 'archief van het ministerie', 'en' => "the ministry's archive"],
			]
		);

		$clean = AppMenuExternalApp::clean(app: $app, index: 0);

		$this->assertSame(expected: ['nl' => 'archief van het ministerie', 'en' => "the ministry's archive"], actual: $clean['payoff']);
		$this->assertSame(expected: 'Records system', actual: AppMenuExternalApp::inLanguage(value: $clean['title'], language: 'en_GB'));
		$this->assertSame(expected: 'Documentair systeem', actual: AppMenuExternalApp::inLanguage(value: $clean['title'], language: 'nl'));
		$this->assertSame(expected: 'Documentair systeem', actual: AppMenuExternalApp::inLanguage(value: $clean['title'], language: 'de'));
		$this->assertSame(expected: 'Wiki', actual: AppMenuExternalApp::inLanguage(value: 'Wiki', language: 'en'));
	}//end testATitleAndPayoffMayBeWordsPerLanguage()

	/**
	 * More than MAX apps, a keyed list or a list with a non-array entry is refused.
	 *
	 * @return void
	 */
	public function testABadListIsRefused(): void {
		$this->assertNull(AppMenuExternalApp::cleanList(apps: array_fill(0, (AppMenuExternalApp::MAX + 1), self::app())));
		$this->assertNull(AppMenuExternalApp::cleanList(apps: ['a' => self::app()]));
		$this->assertNull(AppMenuExternalApp::cleanList(apps: [self::app(), 'wiki']));
	}//end testABadListIsRefused()

	/**
	 * Fields of the wrong type.
	 *
	 * @return array<string, array{0: array<string, mixed>}> The cases.
	 */
	public static function badFields(): array {
		return [
			'title not a string' => [['title' => 42]],
			'url not a string' => [['url' => ['https://wiki.example.org']]],
			'url too long' => [['url' => 'https://wiki.example.org/' . str_repeat('a', 2000)]],
			'icon not an array' => [['icon' => 'shield']],
			'icon with two members' => [['icon' => ['library' => 'shield', 'upload' => 'x']]],
			'title map keyed by a non-language' => [['title' => ['wiki' => 'Wiki']]],
			'title map with markup' => [['title' => ['nl' => 'Wiki', 'en' => '<b>Wiki</b>']]],
			'title map without text' => [['title' => ['nl' => '', 'en' => '']]],
			'empty title map' => [['title' => []]],
			'payoff map with a list value' => [['payoff' => ['nl' => ['archief']]]],
		];
	}//end badFields()

	/**
	 * An app with a field of the wrong type is refused.
	 *
	 * @param array<string, mixed> $override The bad field.
	 *
	 * @return void
	 */
	#[DataProvider('badFields')]
	public function testAFieldOfTheWrongTypeIsRefused(array $override): void {
		$this->assertNull(AppMenuExternalApp::clean(app: array_merge(self::app(), $override), index: 0));
	}//end testAFieldOfTheWrongTypeIsRefused()
}//end class
