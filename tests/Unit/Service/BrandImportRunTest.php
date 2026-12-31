<?php

/**
 * Unit tests for BrandImportRun, the state one brand import carries from detection to its plans.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\BrandDocument;
use OCA\Thematiq\Service\BrandImportRun;
use OCA\Thematiq\Service\BrandSelection;
use PHPUnit\Framework\TestCase;

/**
 * A run starts empty, keeps its source name and selection fixed, and collects what the import finds.
 */
class BrandImportRunTest extends TestCase {

	/**
	 * A new run has its source name and selection, no source id, nothing detected and no plans.
	 *
	 * @return void
	 */
	public function testANewRunStartsEmpty(): void {
		$selection = new BrandSelection(document: new BrandDocument(content: 'x'), keys: ['colors']);
		$run = new BrandImportRun(sourceName: 'brand.json', selection: $selection);

		$this->assertSame(expected: 'brand.json', actual: $run->sourceName);
		$this->assertSame(expected: $selection, actual: $run->selection);
		$this->assertSame(expected: '', actual: $run->sourceId);
		$this->assertSame(expected: [], actual: $run->detected);
		$this->assertSame(expected: [], actual: $run->plans);
	}//end testANewRunStartsEmpty()

	/**
	 * The import fills in the source id, what it detected and its plans as it goes.
	 *
	 * @return void
	 */
	public function testTheImportFillsInWhatItFinds(): void {
		$run = new BrandImportRun(sourceName: 'brand.json', selection: new BrandSelection(document: new BrandDocument(content: 'x'), keys: []));
		$run->sourceId = 'src-1';
		$run->detected = ['colors' => 3];
		$run->plans = ['colors' => ['action' => 'create']];

		$this->assertSame(expected: 'src-1', actual: $run->sourceId);
		$this->assertSame(expected: ['colors' => 3], actual: $run->detected);
		$this->assertSame(expected: ['colors' => ['action' => 'create']], actual: $run->plans);
	}//end testTheImportFillsInWhatItFinds()

	/**
	 * The source name cannot be changed once the run has started.
	 *
	 * @return void
	 */
	public function testTheSourceNameCannotBeChanged(): void {
		$run = new BrandImportRun(sourceName: 'brand.json', selection: new BrandSelection(document: new BrandDocument(content: 'x'), keys: []));

		$this->expectException(exception: \Error::class);
		$run->sourceName = 'other.json';
	}//end testTheSourceNameCannotBeChanged()
}//end class
