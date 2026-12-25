<?php

/**
 * Unit tests for the audit log store.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\AuditLogStore;
use OCP\Files\AppData\IAppDataFactory;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFile;
use OCP\Files\SimpleFS\ISimpleFolder;
use PHPUnit\Framework\TestCase;

/**
 * Appends json lines to one file and rotates it past one megabyte.
 */
class AuditLogStoreTest extends TestCase {

	/**
	 * In-memory folder content, file name to text.
	 *
	 * @var array<string,string>
	 */
	private array $files = [];

	/**
	 * Build a store over an in-memory folder.
	 *
	 * @param array<string,string> $files The files the folder starts with.
	 *
	 * @return AuditLogStore
	 */
	private function store(array $files = []): AuditLogStore {
		$this->files = $files;
		$folder = $this->createMock(ISimpleFolder::class);
		$folder->method('fileExists')->willReturnCallback(fn (string $name): bool => array_key_exists($name, $this->files));
		$folder->method('getFile')->willReturnCallback(
			function (string $name): ISimpleFile {
				$file = $this->createMock(ISimpleFile::class);
				$file->method('getContent')->willReturn($this->files[$name]);
				$file->method('putContent')->willReturnCallback(function (string $content) use ($name): void {
					$this->files[$name] = $content;
				});
				return $file;
			}
		);
		$folder->method('newFile')->willReturnCallback(function (string $name, string $content): ISimpleFile {
			$this->files[$name] = $content;
			return $this->createMock(ISimpleFile::class);
		});
		$appData = $this->createMock(IAppData::class);
		$appData->method('getFolder')->with('audit')->willReturn($folder);
		$factory = $this->createMock(IAppDataFactory::class);
		$factory->method('get')->with(Application::APP_ID)->willReturn($appData);
		return new AuditLogStore($factory);
	}//end store()

	/**
	 * An empty folder reads as two empty strings.
	 *
	 * @return void
	 */
	public function testReadOfAnEmptyFolder(): void {
		self::assertSame(['', ''], $this->store()->read());
	}//end testReadOfAnEmptyFolder()

	/**
	 * A read returns the rotated file first and the live one second.
	 *
	 * @return void
	 */
	public function testReadOrder(): void {
		self::assertSame(['old', 'new'], $this->store(['audit.jsonl.1' => 'old', 'audit.jsonl' => 'new'])->read());
	}//end testReadOrder()

	/**
	 * Appending creates the file and then adds lines.
	 *
	 * @return void
	 */
	public function testAppendCreatesThenAdds(): void {
		$store = $this->store();
		$store->append('{"a":1}');
		self::assertSame(['audit.jsonl' => "{\"a\":1}\n"], $this->files);
		$store->append('{"b":2}');
		self::assertSame("{\"a\":1}\n{\"b\":2}\n", $this->files['audit.jsonl']);
	}//end testAppendCreatesThenAdds()

	/**
	 * A file that would pass one megabyte is moved to the rotated name and the live file restarts.
	 *
	 * @return void
	 */
	public function testAppendRotatesAtOneMegabyte(): void {
		$big = str_repeat('x', 1048576 - 4);
		$store = $this->store(['audit.jsonl' => $big]);
		$store->append('line');
		self::assertSame(1048576 + 1, strlen($this->files['audit.jsonl.1']));
		self::assertTrue(str_ends_with($this->files['audit.jsonl.1'], "line\n"));
		self::assertSame('', $this->files['audit.jsonl']);
	}//end testAppendRotatesAtOneMegabyte()

	/**
	 * A file exactly at the limit is not rotated yet.
	 *
	 * @return void
	 */
	public function testAppendAtTheLimitDoesNotRotate(): void {
		$store = $this->store(['audit.jsonl' => str_repeat('x', 1048576 - 5)]);
		$store->append('line');
		self::assertArrayNotHasKey('audit.jsonl.1', $this->files);
		self::assertSame(1048576, strlen($this->files['audit.jsonl']));
	}//end testAppendAtTheLimitDoesNotRotate()

	/**
	 * A missing audit folder is created.
	 *
	 * @return void
	 */
	public function testMissingFolderIsCreated(): void {
		$folder = $this->createMock(ISimpleFolder::class);
		$folder->method('fileExists')->willReturn(false);
		$appData = $this->createMock(IAppData::class);
		$appData->method('getFolder')->willThrowException(new NotFoundException());
		$appData->expects(self::once())->method('newFolder')->with('audit')->willReturn($folder);
		$factory = $this->createMock(IAppDataFactory::class);
		$factory->method('get')->willReturn($appData);
		self::assertSame(['', ''], (new AuditLogStore($factory))->read());
	}//end testMissingFolderIsCreated()
}//end class
