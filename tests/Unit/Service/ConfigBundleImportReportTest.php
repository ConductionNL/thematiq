<?php

/**
 * Unit tests for ConfigBundleImportReport, the summary an admin sees after importing a config bundle.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\BundleExtraSections;
use OCA\Thematiq\Service\ConfigBundleImportReport;
use OCA\Thematiq\Service\ConfigBundleSections;
use OCA\Thematiq\Service\CustomTokenSetsBundleSection;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * The summary counts what each section resolved to; the accepted answer says whether it was applied.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
#[CoversClass(ConfigBundleImportReport::class)]
#[UsesClass(ConfigBundleSections::class)]
final class ConfigBundleImportReportTest extends TestCase {

	/**
	 * A report whose extra sections summarise as given.
	 *
	 * @param array<string, mixed> $extraSummary What the extra sections report.
	 * @param array<string, mixed> $extra        The resolved extra sections they are expected to receive.
	 *
	 * @return ConfigBundleImportReport
	 */
	private function report(array $extraSummary = [], array $extra = []): ConfigBundleImportReport {
		$extraSections = $this->createMock(type: BundleExtraSections::class);
		$extraSections->expects($this->atMost(allowedInvocations: 1))->method('summary')->with($extra)->willReturn($extraSummary);

		return new ConfigBundleImportReport(
			sections: new ConfigBundleSections(
				customTokenSets: $this->createStub(type: CustomTokenSetsBundleSection::class),
				extraSections: $extraSections
			)
		);
	}//end report()

	/**
	 * A resolved bundle as the validation step leaves it.
	 *
	 * @return array<string, mixed>
	 */
	private function resolved(): array {
		return [
			'config' => [
				'tokenSet' => 'zuiddrecht',
				'hideSlogan' => true,
				'showMenuLabels' => false,
				'primaryDrivesComponents' => true,
				'disabledApps' => ['news', 'deck'],
				'upstreamFreshnessEnabled' => false,
				'ignored' => 'not reported',
			],
			'scheduledSwitches' => [['id' => 'a'], ['id' => 'b'], ['id' => 'c']],
			'customOverrides' => ['tokens' => ['--a' => '1', '--b' => '2'], 'skipped' => ['--c']],
			'customTokenSets' => [['id' => 'mine'], ['id' => 'theirs']],
			'customFonts' => [['family' => 'Inter']],
			'extra' => ['assistantMark' => null],
		];
	}//end resolved()

	/**
	 * Every section is summarised: config fields, counts, the custom set ids and the extra sections.
	 *
	 * @return void
	 */
	public function testTheSummaryCountsEverySection(): void {
		$summary = $this->report(extraSummary: ['assistantMark' => ['applied' => false]], extra: ['assistantMark' => null])
			->summary(resolved: $this->resolved());

		$this->assertSame(
			expected: [
				'tokenSet' => 'zuiddrecht',
				'hideSlogan' => true,
				'showMenuLabels' => false,
				'primaryDrivesComponents' => true,
				'disabledAppsCount' => 2,
				'upstreamFreshnessEnabled' => false,
			],
			actual: $summary['config']
		);
		$this->assertSame(expected: ['count' => 3, 'applied' => true], actual: $summary['scheduledSwitches']);
		$this->assertSame(expected: ['applied' => true], actual: $summary['emailFooter']);
		$this->assertSame(expected: ['written' => 2, 'skipped' => 1], actual: $summary['customOverridesCss']);
		$this->assertSame(expected: ['count' => 2, 'ids' => ['mine', 'theirs']], actual: $summary['customTokenSets']);
		$this->assertSame(expected: ['applied' => false], actual: $summary['assistantMark']);
		$this->assertFalse(condition: $summary['customFonts']['applied']);
		$this->assertFalse(condition: $summary['customFonts']['binariesIncluded']);
		$this->assertSame(expected: 1, actual: $summary['customFonts']['recorded']);
		$this->assertStringContainsString(needle: 're-uploaded by hand', haystack: $summary['customFonts']['note']);
		$this->assertArrayNotHasKey(key: 'lifecycle', array: $summary);
	}//end testTheSummaryCountsEverySection()

	/**
	 * Without planned switches in the bundle the switch section is not applied.
	 *
	 * @return void
	 */
	public function testNoPlannedSwitchesMeansNotApplied(): void {
		$resolved = $this->resolved();
		$resolved['scheduledSwitches'] = null;

		$summary = $this->report(extra: ['assistantMark' => null])->summary(resolved: $resolved);

		$this->assertSame(expected: ['count' => 0, 'applied' => false], actual: $summary['scheduledSwitches']);
	}//end testNoPlannedSwitchesMeansNotApplied()

	/**
	 * A dry run is valid but not applied; a real import is applied; the sections are passed through.
	 *
	 * @return void
	 */
	public function testAcceptedSaysWhetherTheImportWasApplied(): void {
		$report = $this->report();

		$this->assertSame(
			expected: ['valid' => true, 'dryRun' => true, 'applied' => false, 'sections' => ['config' => []]],
			actual: $report->accepted(dryRun: true, sections: ['config' => []])
		);
		$this->assertSame(
			expected: ['valid' => true, 'dryRun' => false, 'applied' => true, 'sections' => []],
			actual: $report->accepted(dryRun: false, sections: [])
		);
	}//end testAcceptedSaysWhetherTheImportWasApplied()
}//end class
