<?php

/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\DarkPaletteService;
use OCP\App\IAppManager;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The dark workspace of a set whose light page and workspace are one grey sits
 * below Nextcloud's dark cards, and the page takes it in the dark.
 *
 * @covers \OCA\Thematiq\Service\DarkPaletteService
 * @uses   \OCA\Thematiq\Service\ContrastService
 * @uses   \OCA\Thematiq\Service\CssParserService
 * @uses   \OCA\Thematiq\Service\ColourRgba
 * @uses   \OCA\Thematiq\Service\RuntimeFile\AppFilePath
 * @uses   \OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore
 * @uses   \OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames
 * @uses   \OCA\Thematiq\Service\RuntimeFile\LocalFile
 * @uses   \OCA\Thematiq\Service\ContrastActionCheck
 * @uses   \OCA\Thematiq\Service\ContrastCandidateVerdict
 * @uses   \OCA\Thematiq\Service\CssVarResolver
 *
 * @spec openspec/specs/dark-mode/spec.md
 */
final class DarkPaletteWorkspaceTest extends TestCase {

	private const SURFACE = '--nldesign-component-content-surface-background-color';

	public function testAOneGreySetGetsTheDarkWorkspaceAndPage(): void {
		$result = $this->service()->withDarkWorkspace(
			light: [self::SURFACE => '#F5F6F8'],
			derived: [self::SURFACE => '#171a20', '--nldesign-color-primary' => '#5b8ac2'],
			theming: ['background_color' => '#f5f6f8']
		);

		$this->assertSame('#121315', $result[self::SURFACE]);
		$this->assertSame('#121315', $result['--color-background-plain']);
		$this->assertSame('var(--color-main-text)', $result['--color-background-plain-text']);
		$this->assertSame('#5b8ac2', $result['--nldesign-color-primary']);
	}

	public function testADerivedWorkspaceBelowTheCardsIsKept(): void {
		$derived = [self::SURFACE => '#101010'];

		$this->assertSame($derived, $this->service()->withDarkWorkspace(
			light: [self::SURFACE => '#F5F6F8'],
			derived: $derived,
			theming: ['background_color' => '#F5F6F8']
		));
	}

	public function testAPageThatDiffersFromTheWorkspaceIsLeftAlone(): void {
		$derived = [self::SURFACE => '#171a20'];

		$this->assertSame($derived, $this->service()->withDarkWorkspace(
			light: [self::SURFACE => '#F5F6F8'],
			derived: $derived,
			theming: ['background_color' => '#FFFFFF']
		));
	}

	public function testAWorkspaceDeclaredAsAnAliasIsLeftAlone(): void {
		$derived = [self::SURFACE => '#0a172f'];

		$this->assertSame($derived, $this->service()->withDarkWorkspace(
			light: [self::SURFACE => 'var(--c-cobalt-50)'],
			derived: $derived,
			theming: ['background_color' => 'var(--c-cobalt-50)']
		));
	}

	public function testASetWithoutAThemingBackgroundIsLeftAlone(): void {
		$derived = [self::SURFACE => '#171a20'];

		$this->assertSame($derived, $this->service()->withDarkWorkspace(
			light: [self::SURFACE => '#F5F6F8'],
			derived: $derived,
			theming: []
		));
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
