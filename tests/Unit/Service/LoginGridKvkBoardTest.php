<?php

/**
 * Thematiq Login Grid Kvk Board Test.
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
 * @spec openspec/specs/login-widget-grid/spec.md#scenario-kvk-draws-its-board
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LoginGrid;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The shape of the grid the kvk set ships as its default login board.
 */
#[CoversClass(LoginGrid::class)]
class LoginGridKvkBoardTest extends TestCase {

	/**
	 * The resolved grid for a language.
	 *
	 * @param string $language The language.
	 *
	 * @return array{formSide: string, widgets: list<array<string, mixed>>} The grid.
	 */
	private static function kvkGrid(string $language): array {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		foreach ($manifest as $set) {
			if ($set['id'] === 'kvk') {
				$grid = LoginGrid::fromSource(source: ($set['login'] ?? []), language: $language);
				self::assertNotNull(actual: $grid);

				return $grid;
			}
		}

		self::fail(message: 'The kvk set is not in token-sets.json.');
	}//end kvkGrid()

	/**
	 * The form is at the start, the figures take the full width in the first row and the feature sits under them.
	 *
	 * @return void
	 */
	public function testTheFormIsAtTheStartWithTheFiguresAndTheFeatureUnderThem(): void {
		$grid = self::kvkGrid(language: 'en');

		$this->assertSame(expected: 'start', actual: $grid['formSide']);
		$this->assertSame(
			expected: ['login-figures', 'login-feature'],
			actual: array_column(array: $grid['widgets'], column_key: 'widgetKey')
		);

		[$figures, $feature] = $grid['widgets'];
		$this->assertSame(expected: [0, 0, 12], actual: [$figures['gridX'], $figures['gridY'], $figures['gridWidth']]);
		$this->assertSame(expected: [0, 12], actual: [$feature['gridX'], $feature['gridWidth']]);
		$this->assertGreaterThanOrEqual(
			minimum: ($figures['gridY'] + $figures['gridHeight']),
			actual: $feature['gridY']
		);
	}//end testTheFormIsAtTheStartWithTheFiguresAndTheFeatureUnderThem()

	/**
	 * The figures widget holds two figure cards, each with a label and a value, in both languages.
	 *
	 * @return void
	 */
	public function testTheFiguresWidgetHoldsTwoCardsInEveryLanguage(): void {
		foreach (['nl', 'en'] as $language) {
			$figures = self::kvkGrid(language: $language)['widgets'][0]['props']['figures'];

			$this->assertCount(expectedCount: 2, haystack: $figures, message: $language);
			foreach ($figures as $figure) {
				$this->assertNotSame(expected: '', actual: (string)$figure['label'], message: $language);
				$this->assertNotSame(expected: '', actual: (string)$figure['value'], message: $language);
			}
		}
	}//end testTheFiguresWidgetHoldsTwoCardsInEveryLanguage()

	/**
	 * The login stylesheet makes the form column 560px wide when the page carries an aside.
	 *
	 * @return void
	 */
	public function testTheFormColumnIs560Pixels(): void {
		$css = (string)file_get_contents(__DIR__ . '/../../../css/workplace-login.css');

		$this->assertMatchesRegularExpression(
			pattern: '/--thematiq-login-column:\s*560px;/',
			string: $css
		);
	}//end testTheFormColumnIs560Pixels()
}//end class
