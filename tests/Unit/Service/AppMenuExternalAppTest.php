<?php

/**
 * Unit tests for AppMenuExternalApp: the server side check of the external
 * apps an administrator adds to the apps menu.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-external-apps-are-checked-on-the-server
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuExternalApp;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * An app is kept cleaned or refused whole; a list is refused as soon as one entry is.
 */
class AppMenuExternalAppTest extends TestCase {

	/**
	 * A valid app as an administrator writes it.
	 *
	 * @param array<string, mixed> $override Fields to replace.
	 *
	 * @return array<string, mixed>
	 */
	private static function app(array $override = []): array {
		return array_merge(
			['id' => 'wiki', 'title' => ' Wiki ', 'payoff' => 'Our wiki', 'url' => 'https://wiki.example.org/x', 'icon' => ['library' => 'book']],
			$override
		);
	}//end app()

	/**
	 * The key of an app in the menu is its id behind a prefix.
	 *
	 * @return void
	 */
	public function testTheKeyIsTheIdBehindAPrefix(): void {
		$this->assertSame('external-wiki', AppMenuExternalApp::key(app: ['id' => 'wiki']));
	}//end testTheKeyIsTheIdBehindAPrefix()

	/**
	 * A valid app is cleaned: the title trimmed, visible by default, ordered by its position.
	 *
	 * @return void
	 */
	public function testAValidAppIsCleaned(): void {
		$clean = AppMenuExternalApp::clean(app: self::app(), index: 0);

		$this->assertSame(
			[
				'id'      => 'wiki',
				'title'   => 'Wiki',
				'payoff'  => 'Our wiki',
				'url'     => 'https://wiki.example.org/x',
				'icon'    => ['library' => 'book'],
				'visible' => true,
				'order'   => 0,
			],
			$clean
		);
	}//end testAValidAppIsCleaned()

	/**
	 * A written order wins over the position, also as a numeric string.
	 *
	 * @return void
	 */
	public function testAWrittenOrderWinsOverThePosition(): void {
		$clean = AppMenuExternalApp::clean(app: self::app(['order' => '7']), index: 3);

		$this->assertSame(7, $clean['order']);
	}//end testAWrittenOrderWinsOverThePosition()

	/**
	 * An empty id gets a generated one that is itself a valid id.
	 *
	 * @return void
	 */
	public function testAnEmptyIdGetsAGeneratedOne(): void {
		$clean = AppMenuExternalApp::clean(app: self::app(['id' => '']), index: 3);

		$this->assertMatchesRegularExpression('/^[0-9a-f]{12}$/', $clean['id']);
		$this->assertSame(3, $clean['order']);
	}//end testAnEmptyIdGetsAGeneratedOne()

	/**
	 * Apps that are refused whole.
	 *
	 * @return array<string, array{0: array<string, mixed>}>
	 */
	public static function refusedApps(): array {
		return [
			'an unknown library icon' => [self::app(['icon' => ['library' => 'nope']])],
			'no icon'                 => [['id' => 'w', 'title' => 'T', 'url' => 'https://a.b']],
			'an id with a capital'    => [self::app(['id' => 'W'])],
			'an id with a space'      => [self::app(['id' => 'w x'])],
			'an id of 41 characters'  => [self::app(['id' => str_repeat('a', 41)])],
			'an empty title'          => [self::app(['title' => ''])],
			'a title with markup'     => [self::app(['title' => '<b>Wiki</b>'])],
			'a script address'        => [self::app(['url' => 'javascript:alert(1)'])],
			'visible as a string'     => [self::app(['visible' => 'yes'])],
			'an order that is no int' => [self::app(['order' => 'first'])],
		];
	}//end refusedApps()

	/**
	 * An app with one bad field is refused whole.
	 *
	 * @param array<string, mixed> $app The app.
	 *
	 * @return void
	 */
	#[DataProvider('refusedApps')]
	public function testAnAppWithABadFieldIsRefused(array $app): void {
		$this->assertNull(AppMenuExternalApp::clean(app: $app, index: 0));
	}//end testAnAppWithABadFieldIsRefused()

	/**
	 * A list is sorted by order, whatever the order it was written in.
	 *
	 * @return void
	 */
	public function testAListIsSortedByOrder(): void {
		$list = AppMenuExternalApp::cleanList(
			apps: [
				self::app(['id' => 'b', 'order' => 2]),
				self::app(['id' => 'a', 'order' => 1]),
			]
		);

		$this->assertSame(['a', 'b'], array_column($list, 'id'));
	}//end testAListIsSortedByOrder()

	/**
	 * An empty list is a valid list.
	 *
	 * @return void
	 */
	public function testAnEmptyListIsValid(): void {
		$this->assertSame([], AppMenuExternalApp::cleanList(apps: []));
	}//end testAnEmptyListIsValid()

	/**
	 * A list with one bad entry, a repeated id or keys that are not a list is refused whole.
	 *
	 * @return void
	 */
	public function testAListWithAProblemIsRefusedWhole(): void {
		$this->assertNull(AppMenuExternalApp::cleanList(apps: [self::app(['id' => 'a']), self::app(['id' => 'a', 'title' => 'A2'])]));
		$this->assertNull(AppMenuExternalApp::cleanList(apps: [self::app(['id' => 'a']), 'not an app']));
		$this->assertNull(AppMenuExternalApp::cleanList(apps: [self::app(['id' => 'a']), self::app(['id' => 'b', 'url' => 'javascript:alert(1)'])]));
		$this->assertNull(AppMenuExternalApp::cleanList(apps: ['x' => self::app()]));
	}//end testAListWithAProblemIsRefusedWhole()

	/**
	 * Thirty apps are allowed and thirty-one are not.
	 *
	 * @return void
	 */
	public function testAListIsLimitedToThirtyApps(): void {
		$apps = [];
		for ($i = 0; $i < AppMenuExternalApp::MAX; $i++) {
			$apps[] = self::app(['id' => 'app' . $i]);
		}

		$this->assertCount(30, AppMenuExternalApp::cleanList(apps: $apps));

		$apps[] = self::app(['id' => 'one-too-many']);

		$this->assertNull(AppMenuExternalApp::cleanList(apps: $apps));
	}//end testAListIsLimitedToThirtyApps()

	/**
	 * Words in the reader's language, else the language without region, else the first written.
	 *
	 * @return void
	 */
	public function testInLanguagePicksTheReadersLanguage(): void {
		$this->assertSame('Hi', AppMenuExternalApp::inLanguage(value: 'Hi', language: 'nl'));
		$this->assertSame('Hoi', AppMenuExternalApp::inLanguage(value: ['nl' => 'Hoi', 'en' => 'Hi'], language: 'nl_NL'));
		$this->assertSame('Hoi NL', AppMenuExternalApp::inLanguage(value: ['nl_NL' => 'Hoi NL', 'nl' => 'Hoi'], language: 'nl_NL'));
		$this->assertSame('x', AppMenuExternalApp::inLanguage(value: ['en-GB' => 'x', 'en' => 'y'], language: 'en-GB'));
		$this->assertSame('Hi', AppMenuExternalApp::inLanguage(value: ['en' => 'Hi', 'de' => 'Hallo'], language: 'fr'));
		$this->assertSame('Hallo', AppMenuExternalApp::inLanguage(value: ['en' => '', 'de' => 'Hallo'], language: 'fr'));
		$this->assertSame('', AppMenuExternalApp::inLanguage(value: [], language: 'nl'));
	}//end testInLanguagePicksTheReadersLanguage()

	/**
	 * The icon list holds the library, the OpenProject modules, the board and the line icons.
	 *
	 * @return void
	 */
	public function testTheIconListHoldsEveryGroup(): void {
		$icons = AppMenuExternalApp::icons();

		$this->assertArrayHasKey('link', $icons);
		$this->assertArrayHasKey('openproject-work-packages', $icons);
		$this->assertArrayHasKey('openproject-team-planners', $icons);
		$this->assertArrayHasKey('shield-line', $icons);
		$this->assertArrayHasKey('app-wiki', $icons);
	}//end testTheIconListHoldsEveryGroup()

	/**
	 * Only the outline icons are drawn with a stroke, not the filled library or board icons.
	 *
	 * @return void
	 */
	public function testStrokeIconsAreTheOutlineOnes(): void {
		$stroke = AppMenuExternalApp::strokeIcons();

		$this->assertContains('shield-line', $stroke);
		$this->assertContains('openproject-news', $stroke);
		$this->assertNotContains('link', $stroke);
		$this->assertNotContains('app-wiki', $stroke);
		$this->assertNotContains('openproject-gantt', $stroke);
	}//end testStrokeIconsAreTheOutlineOnes()
}//end class
