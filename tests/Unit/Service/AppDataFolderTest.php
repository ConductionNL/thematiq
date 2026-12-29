<?php

/**
 * Tests for AppDataFolder.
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

use OCA\Thematiq\Service\AppDataFolder;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFolder;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A named app data folder is opened when it exists and made when it does not.
 */
#[CoversClass(AppDataFolder::class)]
final class AppDataFolderTest extends TestCase {

	/**
	 * An existing folder is returned and none is made.
	 *
	 * @return void
	 */
	public function testAnExistingFolderIsOpenedWithoutMakingOne(): void {
		$folder  = $this->createMock(ISimpleFolder::class);
		$appData = $this->createMock(IAppData::class);
		$appData->expects($this->once())->method('getFolder')->with('themes')->willReturn($folder);
		$appData->expects($this->never())->method('newFolder');

		$this->assertSame($folder, (new AppDataFolder())->open(appData: $appData, name: 'themes'));
	}

	/**
	 * A missing folder is made and returned.
	 *
	 * @return void
	 */
	public function testAMissingFolderIsMade(): void {
		$folder  = $this->createMock(ISimpleFolder::class);
		$appData = $this->createMock(IAppData::class);
		$appData->method('getFolder')->willThrowException(new NotFoundException());
		$appData->expects($this->once())->method('newFolder')->with('themes')->willReturn($folder);

		$this->assertSame($folder, (new AppDataFolder())->open(appData: $appData, name: 'themes'));
	}
}//end class
