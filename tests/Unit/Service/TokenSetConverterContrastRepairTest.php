<?php

/**
 * The PHP converter normalises colours and repairs contrast exactly as the JavaScript one does.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * tests/Unit/fixtures/contrast-repair/expected.json holds what js/lib/tokenConverter.js emits
 * for three themes (checked by tests/vitest/tokenConverterContrastRepair.spec.js). The admin
 * upload converts through TokenSetConverterService, the nightly sync through the JavaScript
 * module, and both read one mapping table, so a theme must come out the same either way
 * (thematiq#993).
 *
 * `--nldesign-color-text` is left out of the fixture on purpose: the two runtimes already
 * pick a different neutral-ramp step for it (and for background-dark) on development, before
 * any repair runs. That divergence predates this change and is reported, not fixed, here.
 *
 * @spec openspec/specs/token-sync-workflow/spec.md#requirement-converted-and-gated-sync
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColourLiteralParser;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\ConverterColourRepair;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\DesignTokensMapper;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCP\App\IAppManager;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Parity of colour normalisation and contrast repair across the two converter runtimes.
 */
class TokenSetConverterContrastRepairTest extends TestCase {

	/**
	 * The fixture cases.
	 *
	 * @return array<string, array{0: string}> Case name per case.
	 */
	public static function caseProvider(): array {
		$cases = [];
		foreach (array_keys(self::fixture()) as $name) {
			$cases[$name] = [$name];
		}

		return $cases;
	}//end caseProvider()

	/**
	 * The decoded fixture.
	 *
	 * @return array<string, array{input: string, expected: array<string, string>, primary_color: string}>
	 */
	private static function fixture(): array {
		$path = dirname(__DIR__) . '/fixtures/contrast-repair/expected.json';

		return json_decode((string)file_get_contents($path), true);
	}//end fixture()

	/**
	 * Build the converter against the app's own mapping table.
	 *
	 * @return TokenSetConverterService
	 */
	private function converter(): TokenSetConverterService {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));

		return new TokenSetConverterService(
			appManager: $appManager,
			cssParser: new CssParserService(),
			contrast: new ContrastService(),
			dtcgMapper: new DesignTokensMapper(),
			fonts: $this->createMock(originalClassName: FontService::class),
			logger: $this->createMock(originalClassName: LoggerInterface::class)
		);
	}//end converter()

	/**
	 * Every token the JavaScript converter emits for the case, PHP emits identically.
	 *
	 * @param string $name The case.
	 *
	 * @return void
	 */
	#[DataProvider('caseProvider')]
	public function testMatchesTheJavaScriptConverter(string $name): void {
		$case = self::fixture()[$name];
		$result = $this->converter()->convert(content: $case['input'], slug: 'demo', displayName: 'Demo', options: ['repairContrast' => true]);

		$css = (string)preg_replace('#/\*.*?\*/#s', '', (string)$result['css']);
		preg_match_all('/(--[\w-]+)\s*:\s*([^;]+);/', $css, $matches, PREG_SET_ORDER);
		$declared = [];
		foreach ($matches as $match) {
			$declared[$match[1]] = trim($match[2]);
		}

		foreach ($case['expected'] as $token => $value) {
			$this->assertSame(expected: $value, actual: ($declared[$token] ?? null), message: $name . ' ' . $token);
		}

		$this->assertSame(expected: $case['primary_color'], actual: $result['manifestEntry']['theming']['primary_color'] ?? null);
	}//end testMatchesTheJavaScriptConverter()

	/**
	 * An admin's upload keeps its own colours: the repair only runs when the caller asks.
	 *
	 * @return void
	 */
	public function testAnUploadKeepsItsColours(): void {
		$result = $this->converter()->convert(
			content: ".demo-theme {\n\t--utrecht-button-primary-action-background-color: #f0b800;\n}\n",
			slug: 'demo',
			displayName: 'Demo'
		);

		$this->assertStringContainsString(needle: '--nldesign-color-primary: #f0b800;', haystack: (string)$result['css']);
	}//end testAnUploadKeepsItsColours()

	/**
	 * A colour that already passes is never touched, and the report names what was repaired.
	 *
	 * @return void
	 */
	public function testRepairsOnlyWhatFails(): void {
		$repair = new ConverterColourRepair(contrast: new ContrastService());
		$table = json_decode((string)file_get_contents(\dirname(__DIR__, 3) . '/scripts/mapping/nlds-to-nextcloud.json'), true);
		$manifest = ['theming.primary_color' => '#f0b800'];
		$report = [];

		$semantic = $repair->repairContrast(
			semantic: ['--nldesign-color-primary' => '#f0b800', '--nldesign-color-text' => '#333333'],
			table: $table,
			manifest: $manifest,
			report: $report
		);

		$this->assertSame(expected: '#333333', actual: $semantic['--nldesign-color-text']);
		$this->assertNotSame(expected: '#f0b800', actual: $semantic['--nldesign-color-primary']);
		$this->assertSame(expected: $semantic['--nldesign-color-primary'], actual: $manifest['theming.primary_color']);
		// The repaired primary passes on the page but not on the light primary band,
		// so the light-text step is written as a deeper shade of it.
		$this->assertSame(expected: ['--nldesign-color-primary', '--nldesign-color-primary-light-text'], actual: array_column($report, 'target'));
		$this->assertGreaterThanOrEqual(
			expected: 4.5,
			actual: (new ContrastService())->measure(foreground: $semantic['--nldesign-color-primary-light-text'], background: '#e8f0f8')
		);
	}//end testRepairsOnlyWhatFails()

	/**
	 * A repaired token's `-rgb` companion is rewritten to the repaired channels.
	 *
	 * @return void
	 */
	public function testARepairedTokenRewritesItsRgbCompanion(): void {
		$repair = new ConverterColourRepair(contrast: new ContrastService());
		$table = json_decode((string)file_get_contents(\dirname(__DIR__, 3) . '/scripts/mapping/nlds-to-nextcloud.json'), true);
		$manifest = [];
		$report = [];

		$semantic = $repair->repairContrast(
			semantic: ['--nldesign-color-primary' => '#f0b800', '--nldesign-color-primary-rgb' => '240, 184, 0', '--nldesign-color-text' => '#333333'],
			table: $table,
			manifest: $manifest,
			report: $report
		);

		$hex = ltrim($semantic['--nldesign-color-primary'], '#');
		$this->assertNotSame(expected: 'f0b800', actual: $hex);
		$this->assertSame(
			expected: hexdec(substr($hex, 0, 2)) . ', ' . hexdec(substr($hex, 2, 2)) . ', ' . hexdec(substr($hex, 4, 2)),
			actual: $semantic['--nldesign-color-primary-rgb']
		);
	}//end testARepairedTokenRewritesItsRgbCompanion()

	/**
	 * A table without a contrast-repair spec leaves both layers as they are and reports nothing.
	 *
	 * @return void
	 */
	public function testWithoutARepairSpecNothingChanges(): void {
		$repair = new ConverterColourRepair(contrast: new ContrastService());
		$manifest = [];
		$report = [];
		$semantic = ['--nldesign-color-primary' => '#f0b800'];
		$component = ['--nldesign-button-color' => '#f0f0f0'];

		$this->assertSame(expected: $semantic, actual: $repair->repairContrast(semantic: $semantic, table: [], manifest: $manifest, report: $report));
		$this->assertSame(
			expected: $semantic,
			actual: $repair->repairContrast(semantic: $semantic, table: ['contrastRepair' => ['pairs' => 'none']], manifest: $manifest, report: $report)
		);
		$this->assertSame(expected: $component, actual: $repair->repairComponents(component: $component, semantic: $semantic, table: [], report: $report));
		$this->assertSame(expected: [], actual: $report);
		$this->assertSame(expected: [], actual: $manifest);
	}//end testWithoutARepairSpecNothingChanges()

	/**
	 * A primary that reaches 4.5:1 on the light primary and its hover writes no light-text step.
	 *
	 * @spec openspec/specs/primary-light-text-step/spec.md#requirement-text-on-the-light-primary-reaches-451
	 *
	 * @return void
	 */
	public function testAPassingPrimaryWritesNoLightTextStep(): void {
		$repair = new ConverterColourRepair(contrast: new ContrastService());
		$table = json_decode((string)file_get_contents(\dirname(__DIR__, 3) . '/scripts/mapping/nlds-to-nextcloud.json'), true);
		$manifest = [];
		$report = [];

		$semantic = $repair->repairContrast(
			semantic: [
				'--nldesign-color-primary' => '#154273',
				'--nldesign-color-primary-light' => '#e8f0f8',
				'--nldesign-color-primary-light-hover' => '#d4e4f2',
				'--nldesign-color-text' => '#333333',
			],
			table: $table,
			manifest: $manifest,
			report: $report
		);

		$this->assertArrayNotHasKey(key: '--nldesign-color-primary-light-text', array: $semantic);
		$this->assertSame(expected: [], actual: $report);
	}//end testAPassingPrimaryWritesNoLightTextStep()

	/**
	 * hsl(), hsla() and an 8-digit hex are written the way every reader takes them.
	 *
	 * @return void
	 */
	public function testNormalisesColourLiterals(): void {
		$repair = new ColourLiteralParser();
		$this->assertSame(expected: '#002e52', actual: $repair->normalise(value: 'hsl(206 100% 16%)'));
		$this->assertSame(expected: '#1d1d1b', actual: $repair->normalise(value: 'hsl(60, 4%, 11%)'));
		$this->assertSame(expected: 'rgba(0, 0, 0, 0.5)', actual: $repair->normalise(value: 'hsla(0deg 0% 0% / 50%)'));
		$this->assertSame(expected: 'rgba(1, 44, 157, 0.6)', actual: $repair->normalise(value: '#012c9d99'));
		$this->assertNull(actual: $repair->normalise(value: 'inset 0 -4px hsl(0 0% 0%)'));
		$this->assertSame(expected: '#ffffff', actual: $repair->normalise(value: 'white'));
		$this->assertNull(actual: $repair->normalise(value: 'transparent'));
	}//end testNormalisesColourLiterals()
}//end class
