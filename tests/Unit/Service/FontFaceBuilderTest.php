<?php

/**
 * FontFaceBuilder: the stylesheet of stored and bundled fonts.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\BundledFontLibrary;
use OCA\Thematiq\Service\FontFaceBuilder;
use OCA\Thematiq\Service\FontService;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * One @font-face rule per stored font and a :root override for a role that has a font.
 */
#[CoversClass(FontFaceBuilder::class)]
final class FontFaceBuilderTest extends TestCase {

	/**
	 * Build a builder whose URLs are predictable.
	 *
	 * @return FontFaceBuilder The builder.
	 */
	private function builder(): FontFaceBuilder {
		$urls = $this->createStub(IURLGenerator::class);
		$urls->method('linkToRoute')->willReturnCallback(static fn (string $route, array $args): string => '/font/' . $args['id']);

		return new FontFaceBuilder(urlGenerator: $urls, library: new BundledFontLibrary());
	}//end builder()

	/**
	 * A stored body font gets its rule and overrides the body token only.
	 *
	 * @return void
	 */
	public function testAStoredBodyFontOverridesTheBodyToken(): void {
		$css = $this->builder()->build(manifest: ['abc' => ['name' => 'Rijks Sans', 'role' => 'body']], libraryRoles: []);

		$this->assertStringContainsString(needle: 'font-family: "Rijks Sans";', haystack: $css);
		$this->assertStringContainsString(needle: "url('/font/abc')", haystack: $css);
		$this->assertStringContainsString(needle: '--nldesign-font-family: "Rijks Sans", ' . FontService::DEFAULT_FONT_FAMILY . ';', haystack: $css);
		$this->assertStringNotContainsString(needle: '--nldesign-typography-heading-font-family', haystack: $css);
	}//end testAStoredBodyFontOverridesTheBodyToken()

	/**
	 * A name with a quote or backslash cannot leave its string literal.
	 *
	 * @return void
	 */
	public function testANameIsEscapedBeforeItIsInterpolated(): void {
		$css = $this->builder()->build(manifest: ['x' => ['name' => 'A"B\\C', 'role' => 'heading']], libraryRoles: []);

		$this->assertStringContainsString(needle: 'font-family: "A\\"B\\\\C";', haystack: $css);
		$this->assertStringContainsString(needle: '--nldesign-typography-heading-font-family: "A\\"B\\\\C", ', haystack: $css);
	}//end testANameIsEscapedBeforeItIsInterpolated()

	/**
	 * A malformed entry falls back to its id as name and the body role.
	 *
	 * @return void
	 */
	public function testAMalformedEntryFallsBackToIdAndBodyRole(): void {
		$css = $this->builder()->build(manifest: ['odd' => 'not-an-array'], libraryRoles: []);

		$this->assertStringContainsString(needle: '--nldesign-font-family: "odd", ', haystack: $css);
	}//end testAMalformedEntryFallsBackToIdAndBodyRole()

	/**
	 * A library font takes its role before a stored font does.
	 *
	 * @return void
	 */
	public function testALibraryFontWinsItsRole(): void {
		$library = new BundledFontLibrary();
		$names = array_keys($library->families());
		$this->assertNotEmpty(actual: $names);
		$urls = $this->createStub(IURLGenerator::class);
		$urls->method('linkToRoute')->willReturn('/font/s');
		$urls->method('linkTo')->willReturn('/app/font.woff2');
		$builder = new FontFaceBuilder(urlGenerator: $urls, library: $library);

		$css = $builder->build(manifest: ['s' => ['name' => 'Stored', 'role' => 'body']], libraryRoles: ['body' => (string)$names[0]]);

		$this->assertStringContainsString(needle: '--nldesign-font-family: "' . $names[0] . '", ', haystack: $css);
		$this->assertStringNotContainsString(needle: '--nldesign-font-family: "Stored"', haystack: $css);
	}//end testALibraryFontWinsItsRole()
}//end class
