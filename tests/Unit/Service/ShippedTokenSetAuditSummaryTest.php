<?php

/**
 * Tests for ShippedTokenSetAuditService::auditSummary().
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourFunctionEvaluator;
use OCA\Thematiq\Service\ColourRgba;
use OCA\Thematiq\Service\ContrastActionCheck;
use OCA\Thematiq\Service\ContrastCandidateVerdict;
use OCA\Thematiq\Service\ContrastMeasurement;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssDeclarationScanner;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CssVarResolver;
use OCA\Thematiq\Service\DenhaagContrastPairs;
use OCA\Thematiq\Service\ManifestTokenSetChain;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\LocalFile;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use OCA\Thematiq\Service\SettableContrastPairs;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetManifestFile;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * The summary is the full audit without its pair lists, for every shipped set and both levels.
 */
#[CoversClass(ShippedTokenSetAuditService::class)]
#[UsesClass(ColourFunctionEvaluator::class)]
#[UsesClass(ColourRgba::class)]
#[UsesClass(ContrastMeasurement::class)]
#[UsesClass(ContrastService::class)]
#[UsesClass(CssDeclarationScanner::class)]
#[UsesClass(CssParserService::class)]
#[UsesClass(DenhaagContrastPairs::class)]
#[UsesClass(TokenSetManifestFile::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(LocalFile::class)]
#[UsesClass(SetFileReader::class)]
#[UsesClass(SettableContrastPairs::class)]
#[UsesClass(ManifestTokenSetChain::class)]
#[UsesClass(CssVarResolver::class)]
#[UsesClass(ContrastActionCheck::class)]
#[UsesClass(ContrastCandidateVerdict::class)]
class ShippedTokenSetAuditSummaryTest extends TestCase {

	/**
	 * Every shipped set's summary equals its full audit minus `pairs` and `denhaag`.
	 *
	 * @return void
	 */
	public function testTheSummaryIsTheAuditWithoutItsPairs(): void {
		$appPath = dirname(__DIR__, 3);
		$manifest = json_decode((string)file_get_contents($appPath . '/token-sets.json'), true);
		$this->assertIsArray(actual: $manifest);

		$audit = new ShippedTokenSetAuditService(contrast: new ContrastService(), parser: new CssParserService());
		$checked = 0;
		foreach ($manifest as $set) {
			if (is_file($appPath . '/css/tokens/' . $set['id'] . '.css') === false) {
				continue;
			}

			foreach (['AA', 'AAA'] as $level) {
				$full = $audit->auditSet(appPath: $appPath, id: $set['id'], theming: ($set['theming'] ?? []), level: $level);
				unset($full['pairs'], $full['denhaag']);
				$summary = $audit->auditSummary(appPath: $appPath, id: $set['id'], theming: ($set['theming'] ?? []), level: $level);
				$this->assertSame(expected: $full, actual: $summary, message: $set['id'] . ' ' . $level);
			}

			$checked++;
		}

		$this->assertGreaterThan(expected: 10, actual: $checked);
	}//end testTheSummaryIsTheAuditWithoutItsPairs()
}//end class
