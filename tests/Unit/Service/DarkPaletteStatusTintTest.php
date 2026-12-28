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
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CssVarResolver;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\LocalFile;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames;
use OCP\App\IAppManager;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * A dark status tint is darkened until a badge's text reads on it at AA: the
 * hue mixed 65% into the dark ink, and the set's own pill text when it names one.
 *
 *
 * @spec openspec/specs/dark-mode/spec.md
 */
#[CoversClass(DarkPaletteService::class)]
#[UsesClass(ContrastService::class)]
#[UsesClass(CssParserService::class)]
#[UsesClass(ColourRgba::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(DirectoryRuntimeFileStore::class)]
#[UsesClass(RuntimeFileNames::class)]
#[UsesClass(LocalFile::class)]
#[UsesClass(ContrastActionCheck::class)]
#[UsesClass(ContrastCandidateVerdict::class)]
#[UsesClass(CssVarResolver::class)]
final class DarkPaletteStatusTintTest extends TestCase {

	/** The dark ink of the school sets. */
	private const INK = '#e2e3e4';

	public function testATintThatLeavesTheBadgeTextUnderAaIsDarkened(): void {
		$result = $this->service()->withStatusTints(declarations: [
			'--nldesign-color-text' => self::INK,
			'--nl-color-purple-light' => '#181431',
			'--nl-color-teal-light' => '#182f33',
		]);

		foreach (['purple' => '#762f8e', 'teal' => '#1d5e66'] as $hue => $value) {
			$tint = $result['--nl-color-' . $hue . '-light'];
			$text = $this->mix(hue: $value, ink: self::INK);
			$this->assertGreaterThanOrEqual(4.5, (new ContrastService())->measure(foreground: $text, background: $tint), $hue);
			// The smallest step that passes: one step lighter fails.
			$this->assertLessThan(4.6, (new ContrastService())->measure(foreground: $text, background: $tint), $hue);
		}

		$this->assertNotSame('#181431', $result['--nl-color-purple-light']);
	}

	public function testATintThatAlreadyReadsIsKept(): void {
		$declarations = ['--nldesign-color-text' => self::INK, '--nl-color-purple-light' => '#07060f'];

		$this->assertSame($declarations, $this->service()->withStatusTints(declarations: $declarations));
	}

	public function testTheSetsOwnPillTextMustReadToo(): void {
		$result = $this->service()->withStatusTints(declarations: [
			'--nldesign-color-text' => self::INK,
			'--nl-color-green-light' => '#0b280a',
			'--nl-color-green-text' => '#5aa158',
		]);

		$this->assertGreaterThanOrEqual(
			4.5,
			(new ContrastService())->measure(foreground: '#5aa158', background: $result['--nl-color-green-light'])
		);
	}

	public function testATintNoDarknessCanRescueIsKept(): void {
		$declarations = [
			'--nldesign-color-text' => self::INK,
			'--nl-color-green-light' => '#0b280a',
			'--nl-color-green-text' => '#2a4a2a',
		];

		$this->assertSame($declarations, $this->service()->withStatusTints(declarations: $declarations));
	}

	public function testATintTheSetAuthoredInItsDarkBlockIsKept(): void {
		$declarations = ['--nldesign-color-text' => self::INK, '--nl-color-teal-light' => '#182f33'];

		$this->assertSame($declarations, $this->service()->withStatusTints(
			declarations: $declarations,
			protectedTokens: ['--nl-color-teal-light']
		));
	}

	public function testAnAliasedTintOrInkIsLeftAlone(): void {
		$aliasedTint = ['--nldesign-color-text' => self::INK, '--nl-color-teal-light' => 'var(--x)'];
		$aliasedInk = ['--nldesign-color-text' => 'var(--ink)', '--nl-color-teal-light' => '#182f33'];

		$this->assertSame($aliasedTint, $this->service()->withStatusTints(declarations: $aliasedTint));
		$this->assertSame($aliasedInk, $this->service()->withStatusTints(declarations: $aliasedInk));
	}

	/**
	 * The badge text: the hue mixed 65% into the ink.
	 *
	 * @param string $hue The hue.
	 * @param string $ink The ink.
	 *
	 * @return string
	 */
	private function mix(string $hue, string $ink): string {
		$a = sscanf($hue, '#%02x%02x%02x');
		$b = sscanf($ink, '#%02x%02x%02x');
		$out = [];
		foreach ([0, 1, 2] as $i) {
			$out[] = (int)round(($a[$i] * 0.65) + ($b[$i] * 0.35));
		}

		return vsprintf('#%02x%02x%02x', $out);
	}

	private function service(): DarkPaletteService {
		return new DarkPaletteService(
			contrast: new ContrastService(),
			parser: new CssParserService(),
			appManager: $this->createMock(IAppManager::class),
			logger: $this->createMock(LoggerInterface::class),
		);
	}
}
