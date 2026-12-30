<?php

/**
 * Unit tests for ConversionRun, the state one token set conversion fills as it runs.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-converter/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ConversionRun;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A new run starts empty under its slug; source() reports what the steps filled in.
 *
 * @spec openspec/specs/token-set-converter/spec.md
 */
#[CoversClass(ConversionRun::class)]
final class ConversionRunTest extends TestCase {

	/**
	 * The slug names the extracted logo until a step chooses another asset name.
	 *
	 * @return void
	 */
	public function testTheAssetNameStartsAsTheSlug(): void {
		$run = new ConversionRun(slug: 'zuiddrecht', displayName: 'Gemeente Zuiddrecht');

		$this->assertSame(expected: 'zuiddrecht', actual: $run->assetName);
		$this->assertSame(expected: 'zuiddrecht', actual: $run->slug);
		$this->assertSame(expected: 'Gemeente Zuiddrecht', actual: $run->displayName);
	}//end testTheAssetNameStartsAsTheSlug()

	/**
	 * A new run has found nothing yet: no report, no kind, no logo, empty sections and rule input.
	 *
	 * @return void
	 */
	public function testANewRunStartsEmpty(): void {
		$run = new ConversionRun(slug: 'acme', displayName: 'Acme');

		$this->assertNull(actual: $run->sourceName);
		$this->assertNull(actual: $run->sourceVersion);
		$this->assertNull(actual: $run->exportDark);
		$this->assertNull(actual: $run->logo);
		$this->assertFalse(condition: $run->repairContrast);
		$this->assertSame(expected: '', actual: $run->inputKind);
		$this->assertSame(expected: [], actual: $run->report);
		$this->assertSame(expected: [], actual: $run->manifest);
		$this->assertSame(expected: [], actual: $run->ruleTargets);
		$this->assertSame(expected: [], actual: $run->semantic);
		$this->assertSame(expected: 0, actual: $run->imported);
		$this->assertSame(
			expected: ['palette' => [], 'component' => [], 'semantic' => []],
			actual: $run->sections
		);
		$this->assertSame(
			expected: ['declarations' => [], 'byRole' => [], 'slug' => ''],
			actual: $run->ruleInput
		);
	}//end testANewRunStartsEmpty()

	/**
	 * Before any step ran, source() names the set and leaves file name and version empty.
	 *
	 * @return void
	 */
	public function testSourceOfANewRunNamesOnlyTheSet(): void {
		$run = new ConversionRun(slug: 'acme', displayName: 'Acme');

		$this->assertSame(
			expected: ['slug' => 'acme', 'displayName' => 'Acme', 'sourceName' => null, 'sourceVersion' => null],
			actual: $run->source()
		);
	}//end testSourceOfANewRunNamesOnlyTheSet()

	/**
	 * source() reports the file name and package version the steps recorded, not the asset name.
	 *
	 * @return void
	 */
	public function testSourceReportsTheFileNameAndVersionTheStepsRecorded(): void {
		$run = new ConversionRun(slug: 'acme', displayName: 'Acme');
		$run->sourceName    = 'acme-tokens.json';
		$run->sourceVersion = '2.4.0';
		$run->assetName     = 'acme-logo';

		$this->assertSame(
			expected: ['slug' => 'acme', 'displayName' => 'Acme', 'sourceName' => 'acme-tokens.json', 'sourceVersion' => '2.4.0'],
			actual: $run->source()
		);
	}//end testSourceReportsTheFileNameAndVersionTheStepsRecorded()
}//end class
