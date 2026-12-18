<?php

/**
 * ShippedTokenSetAuditService over a small app directory: a failing set and an unusable manifest.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssVarResolver;
use OCA\Thematiq\Service\AuditedTokenSet;
use OCA\Thematiq\Service\ColourFunctionEvaluator;
use OCA\Thematiq\Service\ColourRgba;
use OCA\Thematiq\Service\ContrastMeasurement;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssDeclarationScanner;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\DenhaagContrastPairs;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\LocalFile;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use OCA\Thematiq\Service\SettableContrastPairs;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCP\ICache;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A set whose primary is unreadable measures `fail`, and only manifest entries with an id are audited.
 */
#[CoversClass(ShippedTokenSetAuditService::class)]
#[UsesClass(AuditedTokenSet::class)]
#[UsesClass(ColourFunctionEvaluator::class)]
#[UsesClass(ColourRgba::class)]
#[UsesClass(ContrastMeasurement::class)]
#[UsesClass(ContrastService::class)]
#[UsesClass(CssDeclarationScanner::class)]
#[UsesClass(CssParserService::class)]
#[UsesClass(DenhaagContrastPairs::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(LocalFile::class)]
#[UsesClass(SetFileReader::class)]
#[UsesClass(SettableContrastPairs::class)]
#[UsesClass(\OCA\Thematiq\Service\TokenSetManifestFile::class)]
#[UsesClass(\OCA\Thematiq\Service\ManifestTokenSetChain::class)]
#[UsesClass(CssVarResolver::class)]
final class ShippedTokenSetAuditServiceTailTest extends TestCase {

	/**
	 * The temporary app directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * Build an app directory with a failing and a passing set.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appDir = sys_get_temp_dir() . '/thematiq-shipped-audit-' . bin2hex(random_bytes(4));
		mkdir($this->appDir . '/css/tokens', 0777, true);
		// White text on a white primary on a white page: no pair passes.
		file_put_contents(
			$this->appDir . '/css/tokens/wit.css',
			":root {\n\t--nldesign-color-primary: #ffffff;\n\t--nldesign-color-primary-text: #ffffff;\n\t--nldesign-color-background: #ffffff;\n}\n"
		);
		file_put_contents(
			$this->appDir . '/css/tokens/donker.css',
			":root {\n\t--nldesign-color-primary: #154273;\n\t--nldesign-color-primary-text: #ffffff;\n\t--nldesign-color-background: #ffffff;\n}\n"
		);
	}//end setUp()

	/**
	 * Remove the app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->appDir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * The service under test.
	 *
	 * @return ShippedTokenSetAuditService
	 */
	private function service(): ShippedTokenSetAuditService {
		return new ShippedTokenSetAuditService(contrast: new ContrastService(), parser: new CssParserService());
	}//end service()

	/**
	 * A set that passes neither AA nor AAA is cached and answered as `fail`.
	 *
	 * @return void
	 */
	public function testASetThatPassesNothingMeasuresFail(): void {
		$cache = $this->createMock(originalClassName: ICache::class);
		$cache->method('get')->willReturn(null);
		$cache->expects($this->once())->method('set')->with('level-wit', 'fail', ShippedTokenSetAuditService::WCAG_CACHE_TTL);

		$this->assertSame(
			expected: 'fail',
			actual: $this->service()->computeCachedWcagLevel(cache: $cache, appPath: $this->appDir, tokenSetId: 'wit', tokenSetMeta: ['design_system' => 'nldesign'])
		);
	}//end testASetThatPassesNothingMeasuresFail()

	/**
	 * Only a manifest entry that is an array with an id is audited.
	 *
	 * @return void
	 */
	public function testOnlyEntriesWithAnIdAreAudited(): void {
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode(['broken', ['name' => 'No id'], ['id' => 'donker'], ['id' => 'wit', 'design_system' => 'none']])
		);

		$results = $this->service()->auditAll(appPath: $this->appDir);

		$this->assertSame(expected: ['donker'], actual: array_column($results, 'id'));
		$this->assertSame(expected: 'pass', actual: $results[0]['verdict']);
	}//end testOnlyEntriesWithAnIdAreAudited()
}//end class
