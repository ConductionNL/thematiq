<?php

/**
 * ConverterPairRepair measures one contrast pair and names the token to change.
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
 * @spec openspec/specs/token-sync-workflow/spec.md#requirement-converted-and-gated-sync
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourContrastAdjuster;
use OCA\Thematiq\Service\ColourLiteralParser;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\ConverterPairRepair;
use PHPUnit\Framework\TestCase;

/**
 * A passing pair is left alone, a failing one names the token and a colour that reaches its threshold.
 */
class ConverterPairRepairTest extends TestCase {

	/**
	 * The repair over the real contrast and adjuster services.
	 *
	 * @return ConverterPairRepair
	 */
	private function repairer(): ConverterPairRepair {
		$contrast = new ContrastService();

		return new ConverterPairRepair(
			contrast: $contrast,
			adjuster: new ColourContrastAdjuster(contrast: $contrast, parser: new ColourLiteralParser())
		);
	}//end repairer()

	/**
	 * The context a repair runs in: a white page and no default chains.
	 *
	 * @param array<string, mixed> $defaults The table's defaults.
	 *
	 * @return array{page: array{0: int, 1: int, 2: int}, defaults: array<string, mixed>}
	 */
	private function context(array $defaults=[]): array {
		return ['page' => [255, 255, 255], 'defaults' => $defaults];
	}//end context()

	/**
	 * A fallback is a literal, or a token of the set, tried in order; none gives null.
	 *
	 * @return void
	 */
	public function testFallbackValueWalksTheChainToALiteral(): void {
		$repairer = $this->repairer();
		$semantic = ['--color-a' => '#112233'];
		$defaults = [
			'--bg' => ['--missing', '--color-a'],
			'--fg' => ['--missing', '#ffffff'],
			'--none' => ['--missing'],
		];

		$this->assertSame(expected: '#112233', actual: $repairer->fallbackValue(name: '--bg', semantic: $semantic, defaults: $defaults));
		$this->assertSame(expected: '#ffffff', actual: $repairer->fallbackValue(name: '--fg', semantic: $semantic, defaults: $defaults));
		$this->assertNull(actual: $repairer->fallbackValue(name: '--none', semantic: $semantic, defaults: $defaults));
		$this->assertNull(actual: $repairer->fallbackValue(name: '--unknown', semantic: $semantic, defaults: $defaults));
	}//end testFallbackValueWalksTheChainToALiteral()

	/**
	 * A pair that already meets its threshold needs no repair.
	 *
	 * @return void
	 */
	public function testAPassingPairIsLeftAlone(): void {
		$pair = ['foreground' => '--fg', 'background' => '--bg', 'min' => 4.5];

		$this->assertNull(actual: $this->repairer()->repair(pair: $pair, semantic: ['--fg' => '#000000', '--bg' => '#ffffff'], context: $this->context()));
	}//end testAPassingPairIsLeftAlone()

	/**
	 * A failing foreground is moved until it reaches the threshold on the background.
	 *
	 * @return void
	 */
	public function testAFailingForegroundIsRepairedToTheThreshold(): void {
		$pair = ['foreground' => '--fg', 'background' => '--bg', 'min' => 4.5];

		$repaired = $this->repairer()->repair(pair: $pair, semantic: ['--fg' => '#9a9a9a', '--bg' => '#ffffff'], context: $this->context());

		$this->assertNotNull(actual: $repaired);
		$this->assertSame(expected: '--fg', actual: $repaired[0]);
		$this->assertGreaterThanOrEqual(minimum: 4.5, actual: (new ContrastService())->ratio(first: $repaired[1], second: [255, 255, 255]));
	}//end testAFailingForegroundIsRepairedToTheThreshold()

	/**
	 * A pair that asks to flip turns the foreground white or black.
	 *
	 * @return void
	 */
	public function testAFlipPairTurnsTheForegroundBlackOrWhite(): void {
		$pair = ['foreground' => '--fg', 'background' => '--bg', 'min' => 4.5, 'adjust' => 'flip'];

		$onDark = $this->repairer()->repair(pair: $pair, semantic: ['--fg' => '#333333', '--bg' => '#222222'], context: $this->context());
		$onLight = $this->repairer()->repair(pair: $pair, semantic: ['--fg' => '#eeeeee', '--bg' => '#fafafa'], context: $this->context());

		$this->assertSame(expected: ['--fg', [255, 255, 255]], actual: $onDark);
		$this->assertSame(expected: ['--fg', [0, 0, 0]], actual: $onLight);
	}//end testAFlipPairTurnsTheForegroundBlackOrWhite()

	/**
	 * A pair that repairs its fill changes the background token, and only when the set declares it.
	 *
	 * @return void
	 */
	public function testABackgroundRepairNeedsTheSetToDeclareTheBackground(): void {
		$pair = ['foreground' => '--fg', 'background' => '--bg', 'min' => 4.5, 'repair' => 'background'];
		$defaults = ['--bg' => ['#ffffff']];

		$declared = $this->repairer()->repair(pair: $pair, semantic: ['--fg' => '#ffffff', '--bg' => '#9a9a9a'], context: $this->context());
		$undeclared = $this->repairer()->repair(pair: $pair, semantic: ['--fg' => '#9a9a9a'], context: $this->context(defaults: $defaults));

		$this->assertNotNull(actual: $declared);
		$this->assertSame(expected: '--bg', actual: $declared[0]);
		$this->assertGreaterThanOrEqual(minimum: 4.5, actual: (new ContrastService())->ratio(first: [255, 255, 255], second: $declared[1]));
		$this->assertNull(actual: $undeclared);
	}//end testABackgroundRepairNeedsTheSetToDeclareTheBackground()

	/**
	 * A foreground the set does not declare falls back to `from`, and an undeclared background to the default chain.
	 *
	 * @return void
	 */
	public function testMissingValuesFallBackToFromAndTheDefaultChain(): void {
		$pair = ['foreground' => '--fg', 'from' => '--base', 'background' => '--bg', 'min' => 4.5];
		$context = $this->context(defaults: ['--bg' => ['#ffffff']]);

		$repaired = $this->repairer()->repair(pair: $pair, semantic: ['--base' => '#9a9a9a'], context: $context);
		$nothingToMeasure = $this->repairer()->repair(pair: $pair, semantic: [], context: $context);

		$this->assertNotNull(actual: $repaired);
		$this->assertSame(expected: '--fg', actual: $repaired[0]);
		$this->assertNull(actual: $nothingToMeasure);
	}//end testMissingValuesFallBackToFromAndTheDefaultChain()
}//end class
