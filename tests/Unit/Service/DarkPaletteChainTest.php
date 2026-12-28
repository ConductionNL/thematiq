<?php

/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourRgba;
use OCA\Thematiq\Service\ContrastActionCheck;
use OCA\Thematiq\Service\ContrastCandidateVerdict;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssDeclarationScanner;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CssVarResolver;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\DarkPins;
use OCA\Thematiq\Service\ManifestTokenSetChain;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\LocalFile;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames;
use OCA\Thematiq\Service\TokenSetManifestFile;
use OCP\App\IAppManager;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The dark generator resolves the `extends` chain: a delta-only child derives from its
 * ancestors' light tokens (root first), inherits their hand-authored dark blocks, and its
 * freshness hash follows a parent edit. A set without a parent keeps its old hash.
 *
 *
 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
 */
#[CoversClass(DarkPaletteService::class)]
#[UsesClass(ContrastService::class)]
#[UsesClass(CssParserService::class)]
#[UsesClass(CssDeclarationScanner::class)]
#[UsesClass(DarkPins::class)]
#[UsesClass(ColourRgba::class)]
#[UsesClass(TokenSetManifestFile::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(DirectoryRuntimeFileStore::class)]
#[UsesClass(RuntimeFileNames::class)]
#[UsesClass(LocalFile::class)]
#[UsesClass(ManifestTokenSetChain::class)]
#[UsesClass(ContrastActionCheck::class)]
#[UsesClass(ContrastCandidateVerdict::class)]
#[UsesClass(CssVarResolver::class)]
final class DarkPaletteChainTest extends TestCase {

	private string $appPath = '';

	protected function setUp(): void {
		$this->appPath = sys_get_temp_dir() . '/thematiq-dark-chain-' . getmypid() . '-' . bin2hex(random_bytes(4));
		mkdir($this->appPath . '/css/tokens/dark', 0777, true);
		mkdir($this->appPath . '/css/systems/nldesign', 0777, true);
		copy(__DIR__ . '/../../../css/systems/nldesign/defaults.css', $this->appPath . '/css/systems/nldesign/defaults.css');
		file_put_contents($this->appPath . '/token-sets.json', json_encode([
			['id' => 'root', 'design_system' => 'nldesign'],
			['id' => 'middle', 'design_system' => 'nldesign', 'extends' => 'root'],
			['id' => 'leaf', 'design_system' => 'nldesign', 'extends' => 'middle'],
			['id' => 'alone', 'design_system' => 'nldesign'],
			['id' => 'loop-a', 'design_system' => 'nldesign', 'extends' => 'loop-b'],
			['id' => 'loop-b', 'design_system' => 'nldesign', 'extends' => 'loop-a'],
		]));
		$this->tokens('root', ":root {\n\t--nldesign-color-primary: #1a5fb4;\n\t--nldesign-color-background: #ffffff;\n}\n");
		$this->tokens('middle', ":root {\n\t--nldesign-color-background: #f6f6f6;\n}\n@media (prefers-color-scheme: dark) {\n\t:root {\n\t\t--nldesign-color-background: #101010;\n\t}\n}\n");
		$this->tokens('leaf', ":root {\n\t--nldesign-color-text: #222222;\n}\n");
		$this->tokens('alone', ":root {\n\t--nldesign-color-primary: #1a5fb4;\n\t--nldesign-color-background: #ffffff;\n}\n");
		$this->tokens('loop-a', ":root {\n\t--nldesign-color-primary: #1a5fb4;\n}\n");
		$this->tokens('loop-b', ":root {\n\t--nldesign-color-primary: #c01c28;\n}\n");
	}

	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->appPath));
	}

	public function testALeafDerivesFromItsAncestorsAndInheritsTheirDarkBlock(): void {
		$leaf = $this->service()->generateForSet(setId: 'leaf');

		$this->assertNotNull($leaf);
		// The primary is only declared two levels up; the leaf derives the same dark value from it
		// as a set that declares that primary itself.
		$alone = $this->service()->generateForSet(setId: 'alone');
		$this->assertNotNull($alone);
		$this->assertSame($this->valueOf($alone['css'], '--nldesign-color-primary'), $this->valueOf($leaf['css'], '--nldesign-color-primary'));
		// The middle set's hand-authored dark background reaches the leaf.
		$this->assertStringContainsString('--nldesign-color-background: #101010', $leaf['css']);
	}

	public function testASetWithoutAParentKeepsTheHashOfItsOwnFile(): void {
		$alone = $this->service()->generateForSet(setId: 'alone');
		$own = file_get_contents($this->appPath . '/css/tokens/alone.css');

		$this->assertNotNull($alone);
		$this->assertStringContainsString('(sha256:' . hash('sha256', (string)$own) . ')', $alone['css']);
	}

	public function testAParentEditChangesTheChildsHash(): void {
		$before = $this->service()->generateForSet(setId: 'leaf');
		$this->tokens('root', ":root {\n\t--nldesign-color-primary: #26a269;\n\t--nldesign-color-background: #ffffff;\n}\n");
		$after = $this->service()->generateForSet(setId: 'leaf');

		$this->assertNotNull($before);
		$this->assertNotNull($after);
		$this->assertNotSame($this->hashOf($before['css']), $this->hashOf($after['css']));
	}

	public function testACycleStopsInsteadOfLooping(): void {
		$loop = $this->service()->generateForSet(setId: 'loop-a');

		$this->assertNotNull($loop);
		$this->assertStringContainsString('--nldesign-color-primary:', $loop['css']);
	}

	private function tokens(string $id, string $css): void {
		file_put_contents($this->appPath . '/css/tokens/' . $id . '.css', $css);
	}

	private function valueOf(string $css, string $token): string {
		preg_match('/' . preg_quote($token, '/') . ':\s*([^;]+);/', $css, $match);

		return $match[1] ?? '';
	}

	private function hashOf(string $css): string {
		preg_match('/\(sha256:([0-9a-f]{64})\)/', $css, $match);

		return $match[1] ?? '';
	}

	private function service(): DarkPaletteService {
		$appManager = $this->createMock(IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appPath);

		return new DarkPaletteService(
			contrast: new ContrastService(),
			parser: new CssParserService(),
			appManager: $appManager,
			logger: $this->createMock(LoggerInterface::class),
		);
	}
}
