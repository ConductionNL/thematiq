<?php

/**
 * Tests for PackageSizeBudget.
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

use OCA\Thematiq\Service\BrandingPackageReader;
use OCA\Thematiq\Service\PackageSizeBudget;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * Files under the file limit are still refused once the package passes its limit.
 */
#[CoversClass(PackageSizeBudget::class)]
final class PackageSizeBudgetTest extends TestCase {

	/**
	 * The file that takes the package over 64 MB is refused.
	 *
	 * @return void
	 */
	public function testThePackageLimitIsEnforced(): void {
		$budget = new PackageSizeBudget();
		$files = intdiv(BrandingPackageReader::MAX_TOTAL_BYTES, BrandingPackageReader::MAX_FILE_BYTES);
		for ($i = 0; $i < $files; $i++) {
			$budget->admit(name: 'f' . $i, size: BrandingPackageReader::MAX_FILE_BYTES);
		}

		$this->expectException(RuntimeException::class);
		$this->expectExceptionMessage('The branding package is larger than 64 MB.');
		$budget->admit(name: 'last', size: 1);
	}//end testThePackageLimitIsEnforced()

	/**
	 * One file over 4 MB is refused by name.
	 *
	 * @return void
	 */
	public function testTheFileLimitIsEnforced(): void {
		$this->expectExceptionMessage('The package file big.css is larger than 4 MB.');
		(new PackageSizeBudget())->admit(name: 'big.css', size: (BrandingPackageReader::MAX_FILE_BYTES + 1));
	}//end testTheFileLimitIsEnforced()
}//end class
