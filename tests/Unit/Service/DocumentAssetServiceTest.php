<?php

/**
 * The document house style's stored assets: reading, removing and refusing.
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
 * @spec openspec/specs/document-house-style/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppDataFolder;
use OCA\Thematiq\Service\DocumentAssetService;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFile;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * The edges of the document asset store.
 */
#[CoversClass(DocumentAssetService::class)]
#[UsesClass(AppDataFolder::class)]
class DocumentAssetServiceTest extends TestCase {

	/**
	 * The stored app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $stored = [];

	/**
	 * The app data folder.
	 *
	 * @var ISimpleFolder&MockObject
	 */
	private ISimpleFolder $folder;

	/**
	 * The service under test.
	 *
	 * @var DocumentAssetService
	 */
	private DocumentAssetService $service;

	/**
	 * A service over an in-memory config and a mocked folder.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->stored = [];
		$config       = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, string $default = '') => ($this->stored[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->stored[$key] = $value;
			}
		);
		$this->folder = $this->createMock(originalClassName: ISimpleFolder::class);
		$appData      = $this->createMock(originalClassName: IAppData::class);
		$appData->method('getFolder')->willReturn($this->folder);
		$this->service = new DocumentAssetService(appData: $appData, config: $config);
	}//end setUp()

	/**
	 * A stored value that is not a JSON object reads as no assets.
	 *
	 * @return void
	 */
	public function testACorruptAssetListReadsAsEmpty(): void {
		$this->stored[DocumentAssetService::KEY_ASSETS] = '"not an object"';

		$this->assertSame(expected: [], actual: $this->service->getAssets());
	}//end testACorruptAssetListReadsAsEmpty()

	/**
	 * Delete removes every stored file of the kind and only that kind's metadata.
	 *
	 * @return void
	 */
	public function testDeleteRemovesTheFileAndItsMetadata(): void {
		$this->stored[DocumentAssetService::KEY_ASSETS] = json_encode(['logo' => ['mime' => 'image/png'], 'cover' => ['mime' => 'image/jpeg']]);
		$this->folder->method('fileExists')->willReturnCallback(fn (string $name): bool => $name === 'logo.png');
		$file = $this->createMock(originalClassName: ISimpleFile::class);
		$file->expects($this->once())->method('delete');
		$this->folder->expects($this->once())->method('getFile')->with('logo.png')->willReturn($file);

		$this->service->delete(kind: 'logo');

		$this->assertSame(expected: ['cover' => ['mime' => 'image/jpeg']], actual: $this->service->getAssets());
	}//end testDeleteRemovesTheFileAndItsMetadata()

	/**
	 * An unknown kind is a 404 and nothing is touched.
	 *
	 * @return void
	 */
	public function testDeleteRefusesAnUnknownKind(): void {
		$this->folder->expects($this->never())->method('fileExists');

		try {
			$this->service->delete(kind: 'banner');
			$this->fail('an unknown kind must be refused');
		} catch (RuntimeException $e) {
			$this->assertSame(expected: 404, actual: $e->getCode());
			$this->assertSame(expected: 'Unknown document asset.', actual: $e->getMessage());
		}

		$this->assertSame(expected: [], actual: $this->stored);
	}//end testDeleteRefusesAnUnknownKind()

	/**
	 * Metadata without its file reads as no asset.
	 *
	 * @return void
	 */
	public function testReadOfAMissingFileIsNull(): void {
		$this->stored[DocumentAssetService::KEY_ASSETS] = json_encode(['logo' => ['mime' => 'image/webp']]);
		$this->folder->method('getFile')->with('logo.webp')->willThrowException(new NotFoundException());

		$this->assertNull($this->service->read(kind: 'logo'));
	}//end testReadOfAMissingFileIsNull()

	/**
	 * A footer line that is too long or spans lines is a 422 and is not stored.
	 *
	 * @return void
	 */
	public function testFooterLineRefusesTooLongOrMultiLine(): void {
		foreach ([str_repeat('a', DocumentAssetService::MAX_FOOTER_LINE + 1), "one\ntwo"] as $line) {
			try {
				$this->service->setFooterLine(line: $line);
				$this->fail('the footer line must be refused');
			} catch (RuntimeException $e) {
				$this->assertSame(expected: 422, actual: $e->getCode());
			}
		}

		$this->assertArrayNotHasKey(key: DocumentAssetService::KEY_FOOTER_LINE, array: $this->stored);
		$this->assertSame(expected: str_repeat('a', 200), actual: $this->service->setFooterLine(line: '  ' . str_repeat('a', 200) . ' '));
	}//end testFooterLineRefusesTooLongOrMultiLine()
}//end class
