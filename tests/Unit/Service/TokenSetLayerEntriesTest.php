<?php

/**
 * Unit tests for the layer entries of the token set cascade.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\InternalScopesService;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\StockTokensService;
use OCA\Thematiq\Service\TokenSetLayerEntries;
use OCA\Thematiq\Service\TokenSetWear;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * Each entry names its layer, links a runtime file by route when one was written, and degrades alone.
 */
final class TokenSetLayerEntriesTest extends TestCase {

	/**
	 * Build the entries over the given collaborators.
	 *
	 * @param RuntimeFileLocator|null $runtimeFiles The locator, a stub that finds nothing by default.
	 * @param StockTokensService|null $stockTokens The stock tokens, a stub that reads nothing by default.
	 * @param InternalScopesService|null $internalScopes The internal scopes, a stub with no rules by default.
	 * @param LoggerInterface|null $logger The logger, a stub by default.
	 *
	 * @return TokenSetLayerEntries The entries.
	 */
	private function entries(
		?RuntimeFileLocator $runtimeFiles = null,
		?StockTokensService $stockTokens = null,
		?InternalScopesService $internalScopes = null,
		?LoggerInterface $logger = null,
	): TokenSetLayerEntries {
		return new TokenSetLayerEntries(
			runtimeFiles: ($runtimeFiles ?? $this->createStub(RuntimeFileLocator::class)),
			stockTokens: ($stockTokens ?? $this->createStub(StockTokensService::class)),
			internalScopes: ($internalScopes ?? $this->createStub(InternalScopesService::class)),
			logger: ($logger ?? $this->createStub(LoggerInterface::class)),
		);
	}//end entries()

	/**
	 * A stylesheet with no runtime copy is the shipped file.
	 *
	 * @return void
	 */
	public function testAShippedStylesheetIsAFileEntry(): void {
		$runtimeFiles = $this->createStub(RuntimeFileLocator::class);
		$runtimeFiles->method('inStore')->willReturn(false);

		$this->assertSame(
			expected: ['layer' => 'tokens', 'kind' => 'file', 'file' => 'tokens/zuiddrecht'],
			actual: $this->entries(runtimeFiles: $runtimeFiles)->file(layer: 'tokens', file: 'tokens/zuiddrecht')
		);
	}//end testAShippedStylesheetIsAFileEntry()

	/**
	 * A stylesheet written at runtime is linked by route, under its `css/` name.
	 *
	 * @return void
	 */
	public function testARuntimeStylesheetIsLinkedByRoute(): void {
		$runtimeFiles = $this->createMock(RuntimeFileLocator::class);
		$runtimeFiles->expects($this->once())->method('inStore')->with(name: 'css/tokens/own.css')->willReturn(true);

		$this->assertSame(
			expected: ['layer' => 'tokens', 'kind' => 'runtime', 'name' => 'css/tokens/own.css'],
			actual: $this->entries(runtimeFiles: $runtimeFiles)->file(layer: 'tokens', file: 'tokens/own')
		);
	}//end testARuntimeStylesheetIsLinkedByRoute()

	/**
	 * The stock set's tokens become an inline layer with the id the client replaces by.
	 *
	 * @return void
	 */
	public function testStockTokensAreAnInlineLayerWithTheirId(): void {
		$stock = $this->createStub(StockTokensService::class);
		$stock->method('getCss')->willReturn(':root{--color-primary:#0082c9}');

		$this->assertSame(
			expected: ['layer' => 'tokens', 'kind' => 'inline', 'css' => ':root{--color-primary:#0082c9}', 'id' => 'nldesign-stock-tokens'],
			actual: $this->entries(stockTokens: $stock)->stockTokens()
		);
	}//end testStockTokensAreAnInlineLayerWithTheirId()

	/**
	 * An instance that could not be read gives no stock layer.
	 *
	 * @return void
	 */
	public function testNoStockLayerWhenTheInstanceCouldNotBeRead(): void {
		$stock = $this->createStub(StockTokensService::class);
		$stock->method('getCss')->willReturn(null);

		$this->assertNull($this->entries(stockTokens: $stock)->stockTokens());
	}//end testNoStockLayerWhenTheInstanceCouldNotBeRead()

	/**
	 * Internal scopes are one inline entry, built for the set and the wear of the cascade.
	 *
	 * @return void
	 */
	public function testInternalScopesAreOneInlineEntryForTheSetAndWear(): void {
		$scopes = $this->createMock(InternalScopesService::class);
		$scopes->expects($this->once())
			->method('forSet')
			->with(
				tokenSet: 'zuiddrecht',
				wear: $this->callback(
					fn (TokenSetWear $wear): bool => ($wear->designSystemId === 'nldesign' && $wear->withDark === true)
				)
			)
			->willReturn('.x{--a:1}');

		$this->assertSame(
			expected: [['layer' => 'internal-scopes', 'kind' => 'inline', 'css' => '.x{--a:1}', 'id' => 'thematiq-internal-scopes']],
			actual: $this->entries(internalScopes: $scopes)->internalScopes(
				tokenSet: 'zuiddrecht',
				cascade: ['designSystemId' => 'nldesign', 'withDark' => true]
			)
		);
	}//end testInternalScopesAreOneInlineEntryForTheSetAndWear()

	/**
	 * A set with no internal token values gives no entry.
	 *
	 * @return void
	 */
	public function testNoInternalScopesEntryWithoutRules(): void {
		$scopes = $this->createStub(InternalScopesService::class);
		$scopes->method('forSet')->willReturn('');

		$this->assertSame(
			expected: [],
			actual: $this->entries(internalScopes: $scopes)->internalScopes(
				tokenSet: 'nextcloud',
				cascade: ['designSystemId' => 'nldesign', 'withDark' => false]
			)
		);
	}//end testNoInternalScopesEntryWithoutRules()

	/**
	 * A failing internal scopes layer is skipped and logged; it does not stop the other layers.
	 *
	 * @return void
	 */
	public function testAFailingInternalScopesLayerIsSkippedAndLogged(): void {
		$scopes = $this->createStub(InternalScopesService::class);
		$scopes->method('forSet')->willThrowException(new RuntimeException('broken set'));
		$logger = $this->createMock(LoggerInterface::class);
		$logger->expects($this->once())->method('warning');

		$this->assertSame(
			expected: [],
			actual: $this->entries(internalScopes: $scopes, logger: $logger)->internalScopes(
				tokenSet: 'broken',
				cascade: ['designSystemId' => 'nldesign', 'withDark' => false]
			)
		);
	}//end testAFailingInternalScopesLayerIsSkippedAndLogged()
}//end class
