<?php

/**
 * The services that list an app directory with glob() treat a refused listing as an empty one.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CatalogueEvidence;
use OCA\Thematiq\Service\ColourFunctionEvaluator;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\DenhaagContrastPairs;
use OCA\Thematiq\Service\FontStylesheet;
use OCA\Thematiq\Service\NldesignCssSource;
use OCA\Thematiq\Service\ReuseLicences;
use OCA\Thematiq\Service\RuntimeFile\AppFilePath;
use OCA\Thematiq\Service\SettableContrastPairs;
use OCA\Thematiq\Service\ShellCatalogueFonts;
use OCA\Thematiq\Service\ShellCatalogueService;
use OCA\Thematiq\Service\ShellRoleMapper;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetFontAuditService;
use OCA\Thematiq\Service\TokenSetNotes;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * glob() returns false, not an empty list, for a pattern of 4096 or more
 * characters; an app path that long is the one way to make it refuse.
 */
#[CoversClass(ShellCatalogueService::class)]
#[CoversClass(ShellCatalogueFonts::class)]
#[CoversClass(TokenSetFontAuditService::class)]
#[CoversClass(TokenSetVocabularyAuditService::class)]
#[CoversClass(TokenSetNotes::class)]
#[UsesClass(AppFilePath::class)]
#[UsesClass(CatalogueEvidence::class)]
#[UsesClass(ColourFunctionEvaluator::class)]
#[UsesClass(DenhaagContrastPairs::class)]
#[UsesClass(FontStylesheet::class)]
#[UsesClass(NldesignCssSource::class)]
#[UsesClass(ReuseLicences::class)]
#[UsesClass(SettableContrastPairs::class)]
#[UsesClass(ShellRoleMapper::class)]
#[UsesClass(ShippedTokenSetAuditService::class)]
#[UsesClass(\OCA\Thematiq\Service\ManifestTokenSetChain::class)]
final class RefusedGlobAppPathTest extends TestCase {

	/**
	 * An app path glob() refuses to expand under.
	 *
	 * @var string
	 */
	private string $appPath;

	/**
	 * Build the path and prove glob() refuses it.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appPath = '/' . str_repeat('a', 5000);
		$this->assertFalse(condition: @glob($this->appPath . '/css/tokens/*.css'), message: 'glob() must refuse this pattern.');
	}//end setUp()

	/**
	 * Run a listing with the platform's warnings about the path silenced.
	 *
	 * @param callable $list The listing.
	 *
	 * @return mixed What it returns.
	 */
	private function quietly(callable $list): mixed {
		set_error_handler(static fn (): bool => true);
		try {
			return $list();
		} finally {
			restore_error_handler();
		}
	}//end quietly()

	/**
	 * The shell catalogue lists no set and no font.
	 *
	 * @return void
	 */
	public function testTheShellCatalogueIsEmpty(): void {
		$service = new ShellCatalogueService(
			declarations: new ShippedTokenSetAuditService(contrast: new ContrastService(), parser: new CssParserService()),
			mapper: new ShellRoleMapper(colours: new ContrastService())
		);

		$catalogue = $this->quietly(list: fn () => $service->build(appPath: $this->appPath, generatedFrom: 'test'));

		$this->assertSame(expected: [], actual: $catalogue['sets']);
		$this->assertSame(expected: [], actual: $catalogue['fonts']);
		$this->assertSame(expected: 'test', actual: $catalogue['generated_from']);
	}//end testTheShellCatalogueIsEmpty()

	/**
	 * The font audit has no set to audit.
	 *
	 * @return void
	 */
	public function testTheFontAuditAuditsNothing(): void {
		$this->assertSame(expected: [], actual: $this->quietly(list: fn () => (new TokenSetFontAuditService())->auditAll(appPath: $this->appPath)));
	}//end testTheFontAuditAuditsNothing()

	/**
	 * The vocabulary audit has no set to audit.
	 *
	 * @return void
	 */
	public function testTheVocabularyAuditAuditsNothing(): void {
		$service = new TokenSetVocabularyAuditService(parser: new CssParserService());

		$this->assertSame(expected: [], actual: $this->quietly(list: fn () => $service->auditAll(appPath: $this->appPath)));
	}//end testTheVocabularyAuditAuditsNothing()

	/**
	 * A set has no notes.
	 *
	 * @return void
	 */
	public function testASetHasNoNotes(): void {
		$this->assertSame(expected: '', actual: $this->quietly(list: fn () => (new TokenSetNotes())->read(appPath: $this->appPath, id: 'rijkshuisstijl')));
	}//end testASetHasNoNotes()
}//end class
