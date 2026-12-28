<?php

/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourFunctionEvaluator;
use OCA\Thematiq\Service\ColourRgba;
use OCA\Thematiq\Service\ContrastActionCheck;
use OCA\Thematiq\Service\ContrastCandidateVerdict;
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
 * The contrast audit measures a set that extends another on its whole chain, root first,
 * so a delta-only child is judged on the colours it actually renders with.
 *
 *
 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
 */
#[CoversClass(ShippedTokenSetAuditService::class)]
#[UsesClass(ManifestTokenSetChain::class)]
#[UsesClass(TokenSetManifestFile::class)]
#[UsesClass(ContrastService::class)]
#[UsesClass(CssParserService::class)]
#[UsesClass(CssDeclarationScanner::class)]
#[UsesClass(ColourRgba::class)]
#[UsesClass(DenhaagContrastPairs::class)]
#[UsesClass(SettableContrastPairs::class)]
#[UsesClass(ColourFunctionEvaluator::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(LocalFile::class)]
#[UsesClass(SetFileReader::class)]
#[UsesClass(CssVarResolver::class)]
#[UsesClass(ContrastActionCheck::class)]
#[UsesClass(ContrastCandidateVerdict::class)]
final class ShippedTokenSetAuditChainTest extends TestCase {

	private string $appPath = '';

	protected function setUp(): void {
		$this->appPath = sys_get_temp_dir() . '/thematiq-audit-chain-' . getmypid() . '-' . bin2hex(random_bytes(4));
		mkdir($this->appPath . '/css/tokens', 0777, true);
		mkdir($this->appPath . '/css/systems/nldesign', 0777, true);
		copy(__DIR__ . '/../../../css/systems/nldesign/defaults.css', $this->appPath . '/css/systems/nldesign/defaults.css');
		copy(__DIR__ . '/../../../css/public-bridge.css', $this->appPath . '/css/public-bridge.css');
		file_put_contents($this->appPath . '/token-sets.json', json_encode([
			['id' => 'parent', 'design_system' => 'nldesign'],
			['id' => 'child', 'design_system' => 'nldesign', 'extends' => 'parent'],
		]));
		file_put_contents($this->appPath . '/css/tokens/parent.css', ":root {\n\t--nldesign-color-primary: #7a1fa2;\n\t--nldesign-color-background: #fafafa;\n}\n");
		file_put_contents($this->appPath . '/css/tokens/child.css', ":root {\n\t--nldesign-color-background: #f0f0f0;\n}\n");
	}

	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->appPath));
	}

	public function testAChildIsMeasuredOnItsParentsTokensWithItsOwnOnTop(): void {
		$audit = new ShippedTokenSetAuditService(new ContrastService(), new CssParserService());

		$resolved = $audit->resolveDeclarations(appPath: $this->appPath, id: 'child', theming: []);

		$this->assertSame('#7a1fa2', $resolved['--nldesign-color-primary']);
		$this->assertSame('#f0f0f0', $resolved['--nldesign-color-background']);
	}

	public function testThePortalCascadeLayersTheParentFirst(): void {
		$audit = new ShippedTokenSetAuditService(new ContrastService(), new CssParserService());

		$cascade = $audit->portalCascade(appPath: $this->appPath, id: 'child');

		$this->assertSame('#7a1fa2', $cascade['--nldesign-color-primary']);
		$this->assertSame('#f0f0f0', $cascade['--nldesign-color-background']);
	}
}
