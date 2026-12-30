<?php

/**
 * Unit tests for BrandSelection, the uploaded multi-brand source and the brand keys chosen from it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/multi-brand-token-sources/spec.md#requirement-a-brand-is-a-custom-token-set-linked-to-its-source
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use Error;
use OCA\Thematiq\Service\BrandDocument;
use OCA\Thematiq\Service\BrandSelection;
use PHPUnit\Framework\TestCase;

/**
 * The selection carries the document and the chosen keys unchanged, and cannot be altered afterwards.
 */
class BrandSelectionTest extends TestCase {

	/**
	 * The document and the keys are exposed exactly as given, in order.
	 *
	 * @return void
	 */
	public function testCarriesDocumentAndKeysUnchanged(): void {
		$document = new BrandDocument('{"brands":{}}', 'brands.json');
		$selection = new BrandSelection($document, ['alpha', 'beta']);

		$this->assertSame($document, $selection->document);
		$this->assertSame(['alpha', 'beta'], $selection->keys);
		$this->assertSame('brands.json', $selection->document->fileName);
	}//end testCarriesDocumentAndKeysUnchanged()

	/**
	 * An empty choice stays empty and a document without a file name keeps none.
	 *
	 * @return void
	 */
	public function testEmptyKeysAndUnnamedDocument(): void {
		$selection = new BrandSelection(new BrandDocument('x'), []);

		$this->assertSame([], $selection->keys);
		$this->assertNull($selection->document->fileName);
		$this->assertSame('x', $selection->document->content);
	}//end testEmptyKeysAndUnnamedDocument()

	/**
	 * The keys cannot be replaced after construction.
	 *
	 * @return void
	 */
	public function testKeysAreReadOnly(): void {
		$selection = new BrandSelection(new BrandDocument('x'), ['a']);

		$this->expectException(Error::class);
		$selection->keys = ['b'];
	}//end testKeysAreReadOnly()
}//end class
