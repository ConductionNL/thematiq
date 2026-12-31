<?php

/**
 * The dark scopes of the overrides file follow Nextcloud unless a dark value exists.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\OverridesCssBuilder;
use OCA\Thematiq\Service\TokenValueValidator;
use OCP\App\IAppManager;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

class OverridesCssBuilderDarkScopesTest extends TestCase {

	/**
	 * The builder.
	 *
	 * @var OverridesCssBuilder
	 */
	private OverridesCssBuilder $builder;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(sys_get_temp_dir());
		$darkPalette = new DarkPaletteService(
			contrast: new ContrastService(),
			parser: new CssParserService(),
			appManager: $appManager,
			logger: $this->createMock(type: LoggerInterface::class)
		);
		$this->builder = new OverridesCssBuilder(darkPalette: $darkPalette, values: new TokenValueValidator());
	}//end setUp()

	/**
	 * The part of the file after the first dark scope, where only dark values may sit.
	 *
	 * @param string $css The file content.
	 *
	 * @return string The dark scopes.
	 */
	private function darkScopes(string $css): string {
		$start = strpos($css, '@media (prefers-color-scheme: dark)');
		$this->assertNotFalse(condition: $start, message: 'the file has a dark scope');

		return substr($css, (int)$start);
	}//end darkScopes()

	/**
	 * A light-only background gets no dark value, so dark mode keeps Nextcloud's own.
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-a-light-only-admin-value-leaves-dark-mode-alone
	 *
	 * @return void
	 */
	public function testALightOnlyMainBackgroundWritesNothingForDark(): void {
		$tokens = ['--color-main-background' => '#fdfcf8', '--color-primary' => '#24578f'];
		$dark = $this->builder->darkValues(tokens: $tokens);

		$this->assertArrayNotHasKey(key: '--color-main-background', array: $dark);
		$css = $this->builder->build(tokens: $tokens, darkTokens: $dark);
		$this->assertStringNotContainsString(needle: '--color-main-background', haystack: $this->darkScopes(css: $css));
	}//end testALightOnlyMainBackgroundWritesNothingForDark()

	/**
	 * A brand override is written for dark with the value the writer derives from it.
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-the-rule-for-every-other-admin-override-is-unchanged
	 *
	 * @return void
	 */
	public function testABrandOverrideIsWrittenForDarkWithItsDerivedValue(): void {
		$tokens = ['--color-primary' => '#24578f'];
		$dark = $this->builder->darkValues(tokens: $tokens);

		$this->assertArrayHasKey(key: '--color-primary', array: $dark);
		$this->assertNotSame(expected: '', actual: $dark['--color-primary']);
		$css = $this->builder->build(tokens: $tokens, darkTokens: $dark);
		$this->assertStringContainsString(
			needle: '--color-primary: ' . $dark['--color-primary'],
			haystack: $this->darkScopes(css: $css)
		);
	}//end testABrandOverrideIsWrittenForDarkWithItsDerivedValue()
}//end class
