<?php

/**
 * Tests for the alias cycle check of FigmaCssValue and the extension cleaning of FilesDetailsSlotService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 * @author   Conduction <info@conduction.nl>
 * @license  EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link     https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FigmaCssValue;
use OCA\Thematiq\Service\FilesDetailsSlotService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

/**
 * Aliases that point at each other are a cycle; anything else is not.
 */
#[CoversClass(FigmaCssValue::class)]
#[CoversClass(FilesDetailsSlotService::class)]
final class FigmaCssValueCyclesTest extends TestCase {

	/**
	 * A chain that returns to a token it already visited cycles; one that ends in a value does not.
	 *
	 * @return void
	 */
	public function testAliasesPointingAtEachOtherCycle(): void {
		$leaves = [
			'a' => ['token' => ['$value' => '{b}']],
			'b' => ['token' => ['$value' => '{a}']],
			'c' => ['token' => ['$value' => '{d}']],
			'd' => ['token' => ['$value' => '#ffffff']],
			'e' => ['token' => ['$value' => 5]],
		];
		$value  = new FigmaCssValue();

		$this->assertTrue($value->cycles(start: 'a', leaves: $leaves));
		$this->assertFalse($value->cycles(start: 'c', leaves: $leaves));
		$this->assertFalse($value->cycles(start: 'e', leaves: $leaves));
		$this->assertFalse($value->cycles(start: 'missing', leaves: $leaves));
	}//end testAliasesPointingAtEachOtherCycle()

	/**
	 * Extensions are lower-cased, stripped of their dot, checked for shape and listed once.
	 *
	 * @return void
	 */
	public function testExtensionsAreCleanedAndDeduplicated(): void {
		$method = new ReflectionMethod(FilesDetailsSlotService::class, 'extensions');
		$input  = ['PDF', '.docx', 5, 'bad ext', 'pdf', str_repeat('a', 11), ' .Md '];

		$this->assertSame(expected: ['pdf', 'docx', 'md'], actual: $method->invoke(null, $input));
		$this->assertSame(expected: [], actual: $method->invoke(null, 'pdf'));
	}//end testExtensionsAreCleanedAndDeduplicated()
}//end class
