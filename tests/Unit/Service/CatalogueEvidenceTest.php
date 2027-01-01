<?php

/**
 * Unit tests for CatalogueEvidence: the manifest meta of one catalogue entry.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/first-time-setup/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CatalogueEvidence;
use PHPUnit\Framework\TestCase;

/**
 * Tests the lookup of one entry's manifest meta.
 */
class CatalogueEvidenceTest extends TestCase {
	/**
	 * A known id returns its own meta and no other entry's.
	 *
	 * @return void
	 */
	public function testMetaOfKnownId(): void {
		$evidence = new CatalogueEvidence(
			appPath: '/apps/thematiq',
			manifest: ['baarn' => ['name' => 'Baarn'], 'denhaag' => ['name' => 'Den Haag']],
			annotations: [],
		);

		$this->assertSame(expected: ['name' => 'Den Haag'], actual: $evidence->metaOf(id: 'denhaag'));
	}//end testMetaOfKnownId()

	/**
	 * An id missing from the manifest has an empty meta, not an error.
	 *
	 * @return void
	 */
	public function testMetaOfUnknownIdIsEmpty(): void {
		$evidence = new CatalogueEvidence(appPath: '/apps/thematiq', manifest: ['baarn' => ['name' => 'Baarn']], annotations: []);

		$this->assertSame(expected: [], actual: $evidence->metaOf(id: 'ghost'));
	}//end testMetaOfUnknownIdIsEmpty()
}//end class
