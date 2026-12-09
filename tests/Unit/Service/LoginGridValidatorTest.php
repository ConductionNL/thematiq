<?php

/**
 * Thematiq Login Grid Validator Test.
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
use OCA\Thematiq\Service\LoginGridValidator;
use PHPUnit\Framework\TestCase;

/**
 * A login grid an administrator saves is checked field by field.
 */
class LoginGridValidatorTest extends TestCase {

	/**
	 * A good grid, with language maps, a future notice and an empty optional field, passes.
	 *
	 * @return void
	 */
	public function testAGoodGridPasses(): void {
		$grid = [
			'formSide' => 'end',
			'widgets' => [
				['widgetKey' => 'login-text', 'gridWidth' => 6, 'props' => ['title' => ['nl' => 'Nieuws', 'en' => ''], 'markdown' => ['nl' => '**Welkom**']]],
				['widgetKey' => 'login-notice', 'gridY' => 1, 'props' => ['text' => 'Onderhoud', 'from' => '2099-01-01']],
				['widgetKey' => 'login-links', 'gridY' => 2, 'props' => ['links' => [['label' => ['nl' => 'Hulp', 'en' => 'Help'], 'url' => '/apps/help']]]],
			],
		];

		$this->assertSame(expected: [], actual: LoginGridValidator::errors(grid: $grid));
	}//end testAGoodGridPasses()

	/**
	 * A widget whose only text sits in another language, deep in a list, is not empty.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public function testTextInOnlyOneNestedLanguageIsNotEmpty(): void {
		$grid = [
			'widgets' => [
				['widgetKey' => 'login-links', 'props' => ['links' => [['label' => ['fy' => 'Help'], 'url' => '/apps/help']]]],
				['widgetKey' => 'login-text', 'gridY' => 1, 'props' => ['title' => ['de' => '']]],
			],
		];

		$this->assertSame(
			expected: [['path' => 'widgets[1].props', 'reason' => 'empty']],
			actual: LoginGridValidator::errors(grid: $grid)
		);
	}//end testTextInOnlyOneNestedLanguageIsNotEmpty()

	/**
	 * Every refused field is named with a reason.
	 *
	 * @return void
	 */
	public function testRefusedFieldsAreNamed(): void {
		$grid = [
			'formSide' => 'left',
			'widgets' => [
				['widgetKey' => 'login-links', 'props' => ['links' => [['label' => 'x', 'url' => 'javascript:alert(1)']]]],
				['widgetKey' => 'my-tasks', 'props' => []],
				['widgetKey' => 'login-image', 'gridX' => 10, 'gridWidth' => 6, 'props' => ['src' => 'data:image/png;base64,AAAA', 'alt' => ['nl' => 5]]],
				['widgetKey' => 'login-feature', 'props' => ['text' => 'Geen titel']],
				['widgetKey' => 'login-text', 'props' => ['markdown' => str_repeat('x', 5000)]],
			],
		];

		$this->assertSame(
			expected: [
				['path' => 'formSide', 'reason' => 'value'],
				['path' => 'widgets[0].props.links[0].url', 'reason' => 'address'],
				['path' => 'widgets[1].widgetKey', 'reason' => 'unknown'],
				['path' => 'widgets[2]', 'reason' => 'place'],
				['path' => 'widgets[2].props.src', 'reason' => 'address'],
				['path' => 'widgets[2].props.alt.nl', 'reason' => 'type'],
				['path' => 'widgets[3].props', 'reason' => 'empty'],
				['path' => 'widgets[4].props.markdown', 'reason' => 'too_long'],
			],
			actual: LoginGridValidator::errors(grid: $grid)
		);
	}//end testRefusedFieldsAreNamed()

	/**
	 * A grid of the wrong shape or with too many widgets is refused as a whole.
	 *
	 * @return void
	 */
	public function testShapeAndCountAreChecked(): void {
		$this->assertSame(expected: [['path' => 'grid', 'reason' => 'shape']], actual: LoginGridValidator::errors(grid: 'x'));
		$this->assertSame(expected: [['path' => 'widgets', 'reason' => 'shape']], actual: LoginGridValidator::errors(grid: ['widgets' => ['a' => []]]));
		$many = array_fill(0, LoginGrid::MAX_WIDGETS + 1, ['widgetKey' => 'login-feature', 'props' => ['title' => 'x']]);
		$this->assertSame(expected: [['path' => 'widgets', 'reason' => 'too_many']], actual: LoginGridValidator::errors(grid: ['widgets' => $many]));
		$this->assertSame(expected: [], actual: LoginGridValidator::errors(grid: ['widgets' => []]));
		$this->assertSame(
			expected: [['path' => 'widgets[0]', 'reason' => 'shape'], ['path' => 'widgets[1].props', 'reason' => 'shape']],
			actual: LoginGridValidator::errors(grid: ['widgets' => ['login-text', ['widgetKey' => 'login-text', 'props' => 'x']]])
		);
	}//end testShapeAndCountAreChecked()
}//end class
