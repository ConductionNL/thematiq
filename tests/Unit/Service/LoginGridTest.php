<?php

/**
 * Thematiq Login Grid Test.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LoginGrid;
use PHPUnit\Framework\TestCase;

/**
 * The login page as a fixed form cell and a grid of public widgets.
 */
class LoginGridTest extends TestCase {

	/**
	 * Neither a grid nor an aside: no grid, so nothing new loads.
	 *
	 * @return void
	 */
	public function testNoGridAndNoAsideGivesNoGrid(): void {
		$this->assertNull(actual: LoginGrid::fromSource(source: [], language: 'nl'));
		$this->assertNull(actual: LoginGrid::fromSource(source: ['title' => 'Inloggen'], language: 'nl'));
		$this->assertNull(actual: LoginGrid::fromSource(source: ['grid' => ['widgets' => []]], language: 'nl'));
	}//end testNoGridAndNoAsideGivesNoGrid()

	/**
	 * KVK ships its login grid explicitly, and it draws exactly what its
	 * aside drew (the aside stays as the fallback without the grid bundle).
	 *
	 * @return void
	 */
	public function testKvkShipsTheSignInBoardsGrid(): void {
		$login = self::shippedLogin()['kvk'];
		$this->assertArrayHasKey(key: 'grid', array: $login);

		foreach (['nl', 'en'] as $language) {
			$shipped = LoginGrid::fromSource(source: $login, language: $language);
			$fromAside = LoginGrid::fromSource(source: ['aside' => $login['aside']], language: $language);
			$this->assertNotNull(actual: $shipped);
			$this->assertSame(expected: $fromAside, actual: $shipped);
		}
	}//end testKvkShipsTheSignInBoardsGrid()

	/**
	 * Only KVK and Zuidwaard ship a login grid or aside (their sign-in boards draw the figures and the
	 * feature card); every other set keeps its login page unchanged.
	 *
	 * @return void
	 */
	public function testOtherSetsShipNoLoginGrid(): void {
		foreach (self::shippedLogin() as $id => $login) {
			if (in_array($id, ['kvk', 'zuidwaard', 'zeeland'], true) === true) {
				continue;
			}

			$this->assertNull(actual: LoginGrid::fromSource(source: $login, language: 'nl'), message: $id);
		}
	}//end testOtherSetsShipNoLoginGrid()

	/**
	 * The `login` block of every shipped token set, by set id.
	 *
	 * @return array<string, array<array-key, mixed>> The blocks.
	 */
	private static function shippedLogin(): array {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$blocks = [];
		foreach ($manifest as $set) {
			$blocks[$set['id']] = ($set['login'] ?? []);
		}

		return $blocks;
	}//end shippedLogin()

	/**
	 * An aside without a grid resolves to the figures across the panel and the feature under them.
	 *
	 * @return void
	 */
	public function testAnAsideKeepsWorkingAsAGrid(): void {
		$source = [
			'aside' => [
				'figures' => [
					['label' => ['nl' => 'Vandaag', 'en' => 'Today'], 'value' => '1.248'],
					['value' => '1,6 dag'],
				],
				'feature' => ['eyebrow' => 'Werkplek', 'title' => ['nl' => 'Alles op één plek', 'en' => 'One place']],
			],
		];

		$grid = LoginGrid::fromSource(source: $source, language: 'en');

		$this->assertSame(expected: 'start', actual: $grid['formSide']);
		$this->assertSame(
			expected: [
				[
					'id' => 'figures',
					'widgetKey' => 'login-figures',
					'gridX' => 0,
					'gridY' => 0,
					'gridWidth' => 12,
					'gridHeight' => 1,
					'props' => ['figures' => [['label' => 'Today', 'value' => '1.248'], ['value' => '1,6 dag']]],
				],
				[
					'id' => 'feature',
					'widgetKey' => 'login-feature',
					'gridX' => 0,
					'gridY' => 1,
					'gridWidth' => 12,
					'gridHeight' => 1,
					'props' => ['eyebrow' => 'Werkplek', 'title' => 'One place'],
				],
			],
			actual: $grid['widgets']
		);
	}//end testAnAsideKeepsWorkingAsAGrid()

	/**
	 * A configured grid wins over an aside; unknown types, widgets off the
	 * grid and widgets with nothing to show are dropped; the form cannot be a widget.
	 *
	 * @return void
	 */
	public function testAGridKeepsOnlyPublicWidgetsOnTheGrid(): void {
		$source = [
			'aside' => ['feature' => ['title' => 'Niet getekend']],
			'grid' => [
				'formSide' => 'end',
				'widgets' => [
					['id' => 'werkplek', 'widgetKey' => 'login-feature', 'gridX' => 6, 'gridWidth' => 6, 'props' => ['title' => 'Werkplek']],
					['widgetKey' => 'login-form', 'props' => []],
					['widgetKey' => 'my-tasks', 'props' => ['title' => 'Mijn taken']],
					['widgetKey' => 'login-feature', 'gridX' => 8, 'gridWidth' => 6, 'props' => ['title' => 'Te breed']],
					['widgetKey' => 'login-feature', 'gridX' => '0', 'props' => ['title' => 'Geen getal']],
					['widgetKey' => 'login-feature', 'props' => ['text' => 'Geen titel']],
					['id' => 'Niet Goed!', 'widgetKey' => 'login-figures', 'gridY' => 2, 'props' => ['figures' => [['value' => '7']]]],
				],
			],
		];

		$grid = LoginGrid::fromSource(source: $source, language: 'nl');

		$this->assertSame(expected: 'end', actual: $grid['formSide']);
		$this->assertSame(expected: ['werkplek', 'login-figures-6'], actual: array_column($grid['widgets'], 'id'));
		$this->assertSame(
			expected: ['gridX' => 6, 'gridY' => 0, 'gridWidth' => 6, 'gridHeight' => 1],
			actual: array_intersect_key($grid['widgets'][0], array_flip(['gridX', 'gridY', 'gridWidth', 'gridHeight']))
		);
	}//end testAGridKeepsOnlyPublicWidgetsOnTheGrid()

	/**
	 * A form side other than `start` or `end` is `start`; no more than the maximum of widgets resolve.
	 *
	 * @return void
	 */
	public function testFormSideAndWidgetCountAreBounded(): void {
		$widgets = array_fill(0, LoginGrid::MAX_WIDGETS + 3, ['widgetKey' => 'login-feature', 'props' => ['title' => 'X']]);

		$grid = LoginGrid::fromSource(source: ['grid' => ['formSide' => 'left', 'widgets' => $widgets]], language: 'nl');

		$this->assertSame(expected: 'start', actual: $grid['formSide']);
		$this->assertCount(expectedCount: LoginGrid::MAX_WIDGETS, haystack: $grid['widgets']);
	}//end testFormSideAndWidgetCountAreBounded()
	/**
	 * Entries that are not widgets, widgets without a type or props, figures with nothing to show and rows off the grid are dropped.
	 *
	 * @return void
	 */
	public function testMalformedAndOffGridWidgetsAreDropped(): void {
		$keep = ['id' => 'keep', 'widgetKey' => 'login-feature', 'props' => ['title' => 'Blijft']];
		$source = [
			'grid' => [
				'widgets' => [
					'not a widget',
					['widgetKey' => 42, 'props' => []],
					['widgetKey' => 'login-feature', 'props' => 'title'],
					['widgetKey' => 'login-figures', 'props' => ['figures' => []]],
					['widgetKey' => 'login-feature', 'gridY' => -1, 'props' => ['title' => 'Boven']],
					['widgetKey' => 'login-feature', 'gridY' => LoginGrid::MAX_ROW + 1, 'props' => ['title' => 'Onder']],
					['widgetKey' => 'login-feature', 'gridHeight' => 0, 'props' => ['title' => 'Plat']],
					$keep,
				],
			],
		];

		$grid = LoginGrid::fromSource(source: $source, language: 'nl');

		$this->assertSame(expected: ['keep'], actual: array_column($grid['widgets'], 'id'));
		$this->assertFalse(condition: LoginGrid::isPlaced(widget: ['gridHeight' => LoginGrid::MAX_ROW + 1]));
		$this->assertTrue(condition: LoginGrid::isPlaced(widget: ['gridY' => LoginGrid::MAX_ROW, 'gridHeight' => LoginGrid::MAX_ROW]));
	}//end testMalformedAndOffGridWidgetsAreDropped()

	/**
	 * A widgets entry that is not a list (a map, a string) gives no grid.
	 *
	 * @return void
	 */
	public function testAWidgetsEntryThatIsNotAListGivesNoGrid(): void {
		$map = ['grid' => ['widgets' => ['one' => ['widgetKey' => 'contact']]]];
		$this->assertNull(actual: LoginGrid::fromSource(source: $map, language: 'nl'));
		$this->assertNull(actual: LoginGrid::fromSource(source: ['grid' => ['widgets' => 'contact']], language: 'nl'));
	}//end testAWidgetsEntryThatIsNotAListGivesNoGrid()
}//end class
