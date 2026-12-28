<?php

/**
 * Unit tests for ConverterComponentRepair: the component pairs it leaves alone.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-converter/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourContrastAdjuster;
use OCA\Thematiq\Service\ColourLiteralParser;
use OCA\Thematiq\Service\ComponentRepairRun;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\ConverterComponentRepair;
use OCA\Thematiq\Service\ConverterPairRepair;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Pins that a passing or unmeasurable component pair is not repaired.
 */
#[CoversClass(\OCA\Thematiq\Service\ConverterComponentRepair::class)]
#[UsesClass(\OCA\Thematiq\Service\ColourContrastAdjuster::class)]
#[UsesClass(\OCA\Thematiq\Service\ColourLiteralParser::class)]
#[UsesClass(\OCA\Thematiq\Service\ComponentRepairRun::class)]
#[UsesClass(\OCA\Thematiq\Service\ContrastService::class)]
#[UsesClass(\OCA\Thematiq\Service\ConverterPairRepair::class)]
#[UsesClass(\OCA\Thematiq\Service\AdaptedToken::class)]
#[UsesClass(\OCA\Thematiq\Service\ColourRgba::class)]
#[UsesClass(\OCA\Thematiq\Service\ContrastActionCheck::class)]
#[UsesClass(\OCA\Thematiq\Service\ContrastCandidateVerdict::class)]
final class ConverterComponentRepairTest extends TestCase {

	/**
	 * Run the repair over a component layer with one pair.
	 *
	 * @param array<string, string> $component The component layer.
	 *
	 * @return ComponentRepairRun
	 */
	private function repaired(array $component): ComponentRepairRun {
		$contrast = new ContrastService();
		$adjuster = new ColourContrastAdjuster(contrast: $contrast, parser: new ColourLiteralParser());
		$run = new ComponentRepairRun(
			semantic: [],
			spec: ['page' => '#ffffff', 'componentPairs' => [['foreground' => '--fg', 'background' => '--bg', 'min' => 4.5]]]
		);
		$run->component = $component;

		$pairs = new ConverterPairRepair(contrast: $contrast, adjuster: $adjuster);
		(new ConverterComponentRepair(contrast: $contrast, adjuster: $adjuster, pairs: $pairs))->repair(run: $run);

		return $run;
	}//end repaired()

	/**
	 * A pair that already passes is kept as declared and reported nowhere.
	 *
	 * @return void
	 */
	public function testAPassingPairIsKept(): void {
		$run = $this->repaired(component: ['--fg' => '#000000', '--bg' => '#ffffff']);

		$this->assertSame(expected: ['--fg' => '#000000', '--bg' => '#ffffff'], actual: $run->component);
		$this->assertSame(expected: [], actual: $run->report);
	}//end testAPassingPairIsKept()

	/**
	 * A foreground that is no colour cannot be measured, so it is kept as declared.
	 *
	 * @return void
	 */
	public function testAnUnmeasurableForegroundIsKept(): void {
		$run = $this->repaired(component: ['--fg' => 'var(--elsewhere)', '--bg' => '#ffffff']);

		$this->assertSame(expected: ['--fg' => 'var(--elsewhere)', '--bg' => '#ffffff'], actual: $run->component);
		$this->assertSame(expected: [], actual: $run->report);
	}//end testAnUnmeasurableForegroundIsKept()

	/**
	 * A failing pair is repaired, so the two cases above are the guards and not a broken repair.
	 *
	 * @return void
	 */
	public function testAFailingPairIsRepaired(): void {
		$run = $this->repaired(component: ['--fg' => '#cccccc', '--bg' => '#ffffff']);

		$this->assertNotSame(expected: '#cccccc', actual: $run->component['--fg']);
		$this->assertCount(expectedCount: 1, haystack: $run->report);
	}//end testAFailingPairIsRepaired()
}//end class
