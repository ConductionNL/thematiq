<?php

/**
 * Unit tests for BundleExtraSections, the assistant mark, document style and app brand parts of a config bundle.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppBrandService;
use OCA\Thematiq\Service\AssistantMarkService;
use OCA\Thematiq\Service\BundleExtraSections;
use OCA\Thematiq\Service\DocumentAssetService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * Each section is exported, validated and applied by its own service; errors name their section.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
#[CoversClass(BundleExtraSections::class)]
final class BundleExtraSectionsTest extends TestCase {

	/**
	 * The assistant mark double.
	 *
	 * @var AssistantMarkService&MockObject
	 */
	private AssistantMarkService&MockObject $assistantMark;

	/**
	 * The document asset double.
	 *
	 * @var DocumentAssetService&MockObject
	 */
	private DocumentAssetService&MockObject $documentAssets;

	/**
	 * The app brand double.
	 *
	 * @var AppBrandService&MockObject
	 */
	private AppBrandService&MockObject $appBrands;

	/**
	 * The sections under test, without the app menu part.
	 *
	 * @var BundleExtraSections
	 */
	private BundleExtraSections $sections;

	/**
	 * Create the doubles and the sections.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->assistantMark  = $this->createMock(type: AssistantMarkService::class);
		$this->documentAssets = $this->createMock(type: DocumentAssetService::class);
		$this->appBrands      = $this->createMock(type: AppBrandService::class);
		$this->sections       = new BundleExtraSections(
			assistantMark: $this->assistantMark,
			documentAssets: $this->documentAssets,
			appBrands: $this->appBrands
		);
	}//end setUp()

	/**
	 * Export gathers each service's section; app brands is an object and there is no app menu part.
	 *
	 * @return void
	 */
	public function testExportGathersEachSection(): void {
		$this->assistantMark->expects($this->once())->method('exportBundle')->willReturn(['mark' => 'dot']);
		$this->documentAssets->expects($this->once())->method('exportBundle')->willReturn(['footerLine' => 'Zuiddrecht']);
		$this->appBrands->expects($this->once())->method('exportBundle')->willReturn([]);

		$export = $this->sections->export();

		$this->assertSame(expected: ['assistantMark', 'documentStyle', 'appBrands'], actual: array_keys($export));
		$this->assertSame(expected: ['mark' => 'dot'], actual: $export['assistantMark']);
		$this->assertSame(expected: ['footerLine' => 'Zuiddrecht'], actual: $export['documentStyle']);
		$this->assertEquals(expected: (object)[], actual: $export['appBrands']);
	}//end testExportGathersEachSection()

	/**
	 * Validate hands each service its section, keeps the resolved values and tags each error with its section.
	 *
	 * @return void
	 */
	public function testValidateResolvesEachSectionAndTagsErrors(): void {
		$setExists = static fn (string $set): bool => $set === 'zuiddrecht';
		$this->assistantMark->expects($this->once())->method('validateBundle')->with(['mark' => 'dot'])
			->willReturn(['value' => ['mark' => 'dot'], 'errors' => []]);
		$this->documentAssets->expects($this->once())->method('validateBundle')->with(null)
			->willReturn(['value' => null, 'errors' => ['footer line too long']]);
		$this->appBrands->expects($this->once())->method('validateBundle')->with(['files' => 'x'], $setExists)
			->willReturn(['value' => null, 'errors' => ['unknown app', 'bad colour']]);

		$result = $this->sections->validate(bundle: ['assistantMark' => ['mark' => 'dot'], 'appBrands' => ['files' => 'x']], setExists: $setExists);

		$this->assertSame(
			expected: ['assistantMark' => ['mark' => 'dot'], 'documentStyle' => null, 'appBrands' => null],
			actual: $result['resolved']
		);
		$this->assertSame(
			expected: [
				['section' => 'documentStyle', 'message' => 'footer line too long'],
				['section' => 'appBrands', 'message' => 'unknown app'],
				['section' => 'appBrands', 'message' => 'bad colour'],
			],
			actual: $result['errors']
		);
	}//end testValidateResolvesEachSectionAndTagsErrors()

	/**
	 * The summary says which sections apply, counts the app brands, never claims binaries and writes nothing.
	 *
	 * @return void
	 */
	public function testSummarySaysWhatApplies(): void {
		$this->assistantMark->expects($this->never())->method('applyBundle');
		$this->documentAssets->expects($this->never())->method('setFooterLine');
		$this->appBrands->expects($this->never())->method('applyBundle');

		$this->assertSame(
			expected: [
				'assistantMark' => ['applied' => true],
				'documentStyle' => ['footerLineApplied' => false, 'binariesIncluded' => false],
				'appBrands' => ['count' => 2, 'applied' => true, 'logosIncluded' => false],
				'appMenu' => ['applied' => false],
			],
			actual: $this->sections->summary(resolved: ['assistantMark' => ['mark' => 'dot'], 'appBrands' => ['a' => [], 'b' => []]])
		);
		$this->assertSame(
			expected: ['count' => 0, 'applied' => false, 'logosIncluded' => false],
			actual: $this->sections->summary(resolved: [])['appBrands']
		);
	}//end testSummarySaysWhatApplies()

	/**
	 * Apply writes every resolved section through its service.
	 *
	 * @return void
	 */
	public function testApplyWritesEveryResolvedSection(): void {
		$this->assistantMark->expects($this->once())->method('applyBundle')->with(['mark' => 'dot']);
		$this->documentAssets->expects($this->once())->method('setFooterLine')->with('Zuiddrecht');
		$this->appBrands->expects($this->once())->method('applyBundle')->with(['files' => []]);

		$this->sections->apply(resolved: ['assistantMark' => ['mark' => 'dot'], 'documentStyle' => 'Zuiddrecht', 'appBrands' => ['files' => []]]);
	}//end testApplyWritesEveryResolvedSection()

	/**
	 * Apply leaves a section that resolved to nothing untouched.
	 *
	 * @return void
	 */
	public function testApplySkipsSectionsThatResolvedToNothing(): void {
		$this->assistantMark->expects($this->never())->method('applyBundle');
		$this->documentAssets->expects($this->never())->method('setFooterLine');
		$this->appBrands->expects($this->never())->method('applyBundle');

		$this->sections->apply(resolved: ['assistantMark' => null, 'appMenu' => ['hidden' => []]]);
	}//end testApplySkipsSectionsThatResolvedToNothing()
}//end class
