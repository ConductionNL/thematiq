<?php

/**
 * Unit tests for ComponentRepairRun.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sync-workflow/spec.md#requirement-converted-and-gated-sync
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ComponentRepairRun;
use PHPUnit\Framework\TestCase;

/**
 * One repair run reads its section as given, with white as the page and nothing else as the default.
 *
 * @covers \OCA\Thematiq\Service\ComponentRepairRun
 */
class ComponentRepairRunTest extends TestCase {

	/**
	 * A new run keeps its inputs and starts with an empty component layer and report on a white page.
	 *
	 * @return void
	 */
	public function testANewRunStartsEmptyOnAWhitePage(): void {
		$run = new ComponentRepairRun(semantic: ['--a' => '#000000'], spec: ['page' => '#101010']);

		$this->assertSame(expected: ['--a' => '#000000'], actual: $run->semantic);
		$this->assertSame(expected: ['page' => '#101010'], actual: $run->spec);
		$this->assertSame(expected: [], actual: $run->component);
		$this->assertSame(expected: [], actual: $run->report);
		$this->assertSame(expected: [255, 255, 255], actual: $run->page);
	}//end testANewRunStartsEmptyOnAWhitePage()

	/**
	 * The page colour is the section's, and white when the section names none.
	 *
	 * @return void
	 */
	public function testThePageColourIsTheSectionsOrWhite(): void {
		$named = new ComponentRepairRun(semantic: [], spec: ['page' => '#101010']);
		$silent = new ComponentRepairRun(semantic: [], spec: []);

		$this->assertSame(expected: '#101010', actual: $named->pageHex());
		$this->assertSame(expected: '#ffffff', actual: $silent->pageHex());
	}//end testThePageColourIsTheSectionsOrWhite()

	/**
	 * The defaults and the component pairs are the section's lists, empty when it has none.
	 *
	 * @return void
	 */
	public function testDefaultsAndPairsComeFromTheSection(): void {
		$pairs = [['fg' => '--x', 'bg' => '--y']];
		$run = new ComponentRepairRun(semantic: [], spec: ['defaults' => ['--x' => '#fff'], 'componentPairs' => $pairs]);
		$empty = new ComponentRepairRun(semantic: [], spec: []);

		$this->assertSame(expected: ['--x' => '#fff'], actual: $run->defaults());
		$this->assertSame(expected: $pairs, actual: $run->pairs());
		$this->assertSame(expected: [], actual: $empty->defaults());
		$this->assertSame(expected: [], actual: $empty->pairs());
	}//end testDefaultsAndPairsComeFromTheSection()
}//end class
