<?php

/**
 * Unit tests for ContrastRepairRun, the state of one contrast repair: the table's
 * section, the page colour and the layers the repair changes.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sync-workflow/spec.md#requirement-converted-and-gated-sync
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastRepairRun;
use PHPUnit\Framework\TestCase;

/**
 * The run hands the repair its defaults and its page context, and starts with empty layers.
 */
class ContrastRepairRunTest extends TestCase {

	/**
	 * A new run has nothing repaired yet.
	 *
	 * @return void
	 */
	public function testANewRunStartsWithEmptyLayers(): void {
		$run = new ContrastRepairRun(spec: ['pairs' => []], page: [255, 255, 255]);

		$this->assertSame(expected: [], actual: $run->semantic);
		$this->assertSame(expected: [], actual: $run->manifest);
		$this->assertSame(expected: [], actual: $run->report);
		$this->assertSame(expected: [], actual: $run->originals);
	}//end testANewRunStartsWithEmptyLayers()

	/**
	 * The defaults are the section's `defaults` entry.
	 *
	 * @return void
	 */
	public function testTheDefaultsAreTheSectionsDefaults(): void {
		$run = new ContrastRepairRun(
			spec: ['pairs' => [], 'defaults' => ['--nldesign-text' => '#000000']],
			page: [255, 255, 255]
		);

		$this->assertSame(expected: ['--nldesign-text' => '#000000'], actual: $run->defaults());
	}//end testTheDefaultsAreTheSectionsDefaults()

	/**
	 * A section without defaults has an empty list of them.
	 *
	 * @return void
	 */
	public function testASectionWithoutDefaultsHasNone(): void {
		$run = new ContrastRepairRun(spec: ['pairs' => []], page: [0, 0, 0]);

		$this->assertSame(expected: [], actual: $run->defaults());
	}//end testASectionWithoutDefaultsHasNone()

	/**
	 * The context is the page colour with the defaults.
	 *
	 * @return void
	 */
	public function testTheContextPairsThePageColourWithTheDefaults(): void {
		$run = new ContrastRepairRun(spec: ['defaults' => ['--a' => '#111111']], page: [10, 20, 30]);

		$this->assertSame(
			expected: ['page' => [10, 20, 30], 'defaults' => ['--a' => '#111111']],
			actual: $run->context()
		);
	}//end testTheContextPairsThePageColourWithTheDefaults()

	/**
	 * The layers are public state a repair writes into, and a run keeps what it is given.
	 *
	 * @return void
	 */
	public function testTheLayersKeepWhatARepairWritesIntoThem(): void {
		$run = new ContrastRepairRun(spec: [], page: [255, 255, 255]);

		$run->semantic['--text'] = '#222222';
		$run->originals['--text'] = '#999999';

		$this->assertSame(expected: ['--text' => '#222222'], actual: $run->semantic);
		$this->assertSame(expected: ['--text' => '#999999'], actual: $run->originals);
		$this->assertSame(expected: [], actual: $run->manifest);
	}//end testTheLayersKeepWhatARepairWritesIntoThem()
}
