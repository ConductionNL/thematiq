<?php

/**
 * Unit tests for splitting a thematiq export into its three token layers.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ThematiqExportLayers;
use PHPUnit\Framework\TestCase;

/**
 * An export's declarations land in palette, component or semantic, with the palette under the set's own prefix.
 */
class ThematiqExportLayersTest extends TestCase {

	/**
	 * The declarations of a small export.
	 *
	 * @var array<string, string>
	 */
	private const DECLARATIONS = [
		'--brand-blue'             => '#00f',
		'--acme-red'               => '#f00',
		'--utrecht-button-bg'      => 'var(--brand-blue)',
		'--nldesign-color-primary' => 'var(--acme-red)',
		'--thematiq-shell-text'    => 'var(--brand-blue, #111)',
	];

	/**
	 * Each declaration lands in its layer; a foreign palette name takes the set's prefix, and references follow it.
	 *
	 * @return void
	 */
	public function testSplitSortsLayersAndReprefixesThePalette(): void {
		$report = [];

		$layers = (new ThematiqExportLayers())->split(declarations: self::DECLARATIONS, slug: 'acme', report: $report);

		$this->assertSame(
			expected: [
				'palette'   => ['--acme-blue' => '#00f', '--acme-red' => '#f00'],
				'component' => ['--utrecht-button-bg' => 'var(--acme-blue)'],
				'semantic'  => [
					'--nldesign-color-primary' => 'var(--acme-red)',
					'--thematiq-shell-text'    => 'var(--acme-blue, #111)',
				],
			],
			actual: $layers
		);
	}//end testSplitSortsLayersAndReprefixesThePalette()

	/**
	 * The report gets one row per declaration after what it held; a renamed token is adapted, the rest kept.
	 *
	 * @return void
	 */
	public function testSplitReportsEveryDeclaration(): void {
		$report = [['source' => 'earlier']];

		(new ThematiqExportLayers())->split(declarations: self::DECLARATIONS, slug: 'acme', report: $report);

		$this->assertSame(expected: ['source' => 'earlier'], actual: $report[0]);
		$this->assertCount(expectedCount: 6, haystack: $report);
		$this->assertSame(
			expected: [
				'source' => '--brand-blue',
				'target' => '--acme-blue',
				'action' => 'adapted',
				'reason' => 'palette-reprefixed',
				'value'  => '#00f',
			],
			actual: $report[1]
		);
		$this->assertSame(
			expected: [
				'source' => '--utrecht-button-bg',
				'target' => '--utrecht-button-bg',
				'action' => 'kept',
				'reason' => 'thematiq-export',
				'value'  => 'var(--acme-blue)',
			],
			actual: $report[3]
		);
		$this->assertSame(
			expected: ['kept', 'kept', 'kept'],
			actual: array_column(array: [$report[2], $report[4], $report[5]], column_key: 'action')
		);
	}//end testSplitReportsEveryDeclaration()

	/**
	 * An empty export gives three empty layers and adds nothing to the report.
	 *
	 * @return void
	 */
	public function testEmptyExportGivesEmptyLayers(): void {
		$report = [];

		$layers = (new ThematiqExportLayers())->split(declarations: [], slug: 'acme', report: $report);

		$this->assertSame(expected: ['palette' => [], 'component' => [], 'semantic' => []], actual: $layers);
		$this->assertSame(expected: [], actual: $report);
	}//end testEmptyExportGivesEmptyLayers()
}//end class
