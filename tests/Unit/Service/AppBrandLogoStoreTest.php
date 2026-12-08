<?php

/**
 * The per-app brand logo store: reading and removing the stored files.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/per-app-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppBrandLogoStore;
use OCA\Thematiq\Service\AppDataFolder;
use OCA\Thematiq\Service\ImageSniffer;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFile;
use OCP\Files\SimpleFS\ISimpleFolder;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * Read and remove over a mocked app data folder.
 */
#[CoversClass(AppBrandLogoStore::class)]
#[UsesClass(AppDataFolder::class)]
class AppBrandLogoStoreTest extends TestCase {

	/**
	 * The app data folder.
	 *
	 * @var ISimpleFolder&MockObject
	 */
	private ISimpleFolder $folder;

	/**
	 * The store under test.
	 *
	 * @var AppBrandLogoStore
	 */
	private AppBrandLogoStore $store;

	/**
	 * A store over a mocked folder.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->folder = $this->createMock(originalClassName: ISimpleFolder::class);
		$appData      = $this->createMock(originalClassName: IAppData::class);
		$appData->method('getFolder')->with(AppBrandLogoStore::FOLDER)->willReturn($this->folder);
		$this->store = new AppBrandLogoStore(appData: $appData, sniffer: new ImageSniffer());
	}//end setUp()

	/**
	 * An unaccepted type reads as nothing without touching the folder.
	 *
	 * @return void
	 */
	public function testReadOfAnUnknownTypeIsNull(): void {
		$this->folder->expects($this->never())->method('getFile');

		$this->assertNull($this->store->read(appId: 'files', size: 'large', mime: 'image/gif'));
	}//end testReadOfAnUnknownTypeIsNull()

	/**
	 * Read returns the bytes of the sanitised file name with the type's extension.
	 *
	 * @return void
	 */
	public function testReadReturnsTheStoredBytes(): void {
		$file = $this->createMock(originalClassName: ISimpleFile::class);
		$file->method('getContent')->willReturn('PNGBYTES');
		$this->folder->expects($this->once())->method('getFile')->with('files_x-large.png')->willReturn($file);

		$this->assertSame(expected: 'PNGBYTES', actual: $this->store->read(appId: 'files_x/..', size: 'large', mime: 'image/png'));
	}//end testReadReturnsTheStoredBytes()

	/**
	 * A missing file reads as nothing.
	 *
	 * @return void
	 */
	public function testReadOfAMissingFileIsNull(): void {
		$this->folder->method('getFile')->willThrowException(new NotFoundException());

		$this->assertNull($this->store->read(appId: 'files', size: 'small', mime: 'image/svg+xml'));
	}//end testReadOfAMissingFileIsNull()

	/**
	 * Remove deletes each stored extension of that app and size, and only those.
	 *
	 * @return void
	 */
	public function testRemoveDeletesEveryStoredExtension(): void {
		$this->folder->method('fileExists')->willReturnCallback(fn (string $name): bool => in_array($name, ['files-small.png', 'files-small.svg'], true));
		$deleted = [];
		$this->folder->method('getFile')->willReturnCallback(
			function (string $name) use (&$deleted): ISimpleFile {
				$file = $this->createMock(originalClassName: ISimpleFile::class);
				$file->method('delete')->willReturnCallback(
					function () use (&$deleted, $name): void {
						$deleted[] = $name;
					}
				);

				return $file;
			}
		);

		$this->store->remove(appId: 'files', size: 'small');

		$this->assertSame(expected: ['files-small.png', 'files-small.svg'], actual: $deleted);
	}//end testRemoveDeletesEveryStoredExtension()
}//end class
