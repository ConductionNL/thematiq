<?php

/**
 * Tests for AppMenuCreateItems.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuCreateItems;
use PHPUnit\Framework\TestCase;

/**
 * The create menu's entries as written, cleaned.
 *
 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
 */
final class AppMenuCreateItemsTest extends TestCase {

	/**
	 * Keeps the three kinds in order, picks the language and keeps the glyph.
	 *
	 * @return void
	 */
	public function testKeepsOwnKindAndPageInOrder(): void {
		$items = AppMenuCreateItems::clean(
			value: [
				['own' => true, 'path' => 'M12 5v14M5 12h14', 'stroke' => 1.6],
				['kind' => 'document', 'label' => ['nl' => 'Nieuw document', 'en' => 'New document']],
				['href' => '/apps/mail/', 'app' => 'mail', 'label' => 'Nieuwe e-mail', 'path' => 'M3 6h18v12H3z'],
			],
			language: 'nl'
		);

		self::assertSame(
			expected: [
				['own' => true, 'path' => 'M12 5v14M5 12h14', 'stroke' => 1.6],
				['kind' => 'document', 'label' => 'Nieuw document'],
				['href' => '/apps/mail/', 'app' => 'mail', 'label' => 'Nieuwe e-mail', 'path' => 'M3 6h18v12H3z'],
			],
			actual: $items
		);
	}//end testKeepsOwnKindAndPageInOrder()

	/**
	 * Drops what could leave the server or carry markup, and unlabelled entries.
	 *
	 * @return void
	 */
	public function testDropsUnsafeAndUnlabelledEntries(): void {
		$items = AppMenuCreateItems::clean(
			value: [
				['href' => 'https://example.com/', 'label' => 'Away'],
				['href' => '//example.com/x', 'label' => 'Away'],
				['href' => '/apps/../settings', 'label' => 'Up'],
				['href' => '/apps/mail/', 'label' => 'Mail', 'app' => 'Mail<b>'],
				['kind' => 'video', 'label' => 'Video'],
				['href' => '/apps/contacts/'],
				['own' => 'yes', 'label' => 'Own'],
				['kind' => 'spreadsheet', 'label' => 'Sheet', 'path' => '<script>'],
				'document',
			],
			language: 'en'
		);

		self::assertSame(
			expected: [
				['href' => '/apps/mail/', 'label' => 'Mail'],
				['kind' => 'spreadsheet', 'label' => 'Sheet'],
			],
			actual: $items
		);
	}//end testDropsUnsafeAndUnlabelledEntries()

	/**
	 * Not a list: nothing; more than the most: cut.
	 *
	 * @return void
	 */
	public function testNotAListOrTooMany(): void {
		self::assertSame(expected: [], actual: AppMenuCreateItems::clean(value: ['a' => ['own' => true]], language: 'en'));
		self::assertSame(expected: [], actual: AppMenuCreateItems::clean(value: 'own', language: 'en'));
		$many = array_fill(0, 20, ['kind' => 'document', 'label' => 'Doc']);
		self::assertCount(expectedCount: AppMenuCreateItems::MAX, haystack: AppMenuCreateItems::clean(value: $many, language: 'en'));
	}//end testNotAListOrTooMany()
}//end class
