<?php

/**
 * Tests for BrandCssCut without the brand's block.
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
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\BrandCssCut;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A source without the brand's own block has no CSS for it.
 */
#[CoversClass(BrandCssCut::class)]
final class BrandCssCutMissingBrandTest extends TestCase {

	/**
	 * No block for the brand gives null.
	 *
	 * @return void
	 */
	public function testNoBrandBlockGivesNull(): void {
		$blocks = [['selector' => ':root', 'declarations' => ['--a' => '1']]];
		$this->assertNull((new BrandCssCut())->css(blocks: $blocks, key: 'nobrand'));
	}//end testNoBrandBlockGivesNull()
}//end class
