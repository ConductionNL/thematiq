<?php

/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetRuntime;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use OCP\App\IAppManager;
use OCP\ICache;
use OCP\ICacheFactory;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Which ids `isValidTokenSet()` accepts: a path-like id is refused before any file is looked at,
 * and any other id must name a stylesheet that exists.
 *
 * @spec openspec/specs/token-sets/spec.md#scenario-path-traversal-with-forward-slash-prevented
 */
class TokenSetServiceValidityTest extends TestCase {

	/**
	 * A release directory with a token set directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * Lay down the release directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appDir = sys_get_temp_dir() . '/thematiq-validity-test-' . uniqid();
		mkdir(directory: $this->appDir . '/css/tokens', recursive: true);
	}//end setUp()

	/**
	 * Remove the release directory and what a test put in it.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach ((glob($this->appDir . '/css/tokens/*.css') ?: []) as $file) {
			unlink(filename: $file);
		}

		if (is_dir($this->appDir . '/css/tokens/sub') === true) {
			unlink(filename: $this->appDir . '/css/tokens/sub/utrecht.css');
			rmdir(directory: $this->appDir . '/css/tokens/sub');
		}

		rmdir(directory: $this->appDir . '/css/tokens');
		rmdir(directory: $this->appDir . '/css');
		rmdir(directory: $this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * An id with a forward slash is refused without the store or the release being asked.
	 *
	 * @spec openspec/specs/token-sets/spec.md#scenario-path-traversal-with-forward-slash-prevented
	 *
	 * @return void
	 */
	public function testAnIdWithAForwardSlashIsRefusedWithoutLookingAtAnyFile(): void {
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->expects($this->never())->method('exists');
		mkdir(directory: $this->appDir . '/css/tokens/sub');
		file_put_contents($this->appDir . '/css/tokens/sub/utrecht.css', ":root {\n}\n");

		$this->assertFalse(condition: $this->service(store: $store)->isValidTokenSet(tokenSetId: '../../etc/passwd'));
		$this->assertFalse(condition: $this->service(store: $store)->isValidTokenSet(tokenSetId: 'sub/utrecht'));
	}//end testAnIdWithAForwardSlashIsRefusedWithoutLookingAtAnyFile()

	/**
	 * An id with two dots is refused without the store being asked, even when a file of that name exists.
	 *
	 * @spec openspec/specs/token-sets/spec.md#scenario-path-traversal-with-dot-dot-prevented
	 *
	 * @return void
	 */
	public function testAnIdWithTwoDotsIsRefusedWithoutLookingAtAnyFile(): void {
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->expects($this->never())->method('exists');
		file_put_contents($this->appDir . '/css/tokens/a..b.css', ":root {\n}\n");

		$this->assertFalse(condition: $this->service(store: $store)->isValidTokenSet(tokenSetId: '..%2F..%2Fetc%2Fpasswd'));
		$this->assertFalse(condition: $this->service(store: $store)->isValidTokenSet(tokenSetId: 'a..b'));
	}//end testAnIdWithTwoDotsIsRefusedWithoutLookingAtAnyFile()

	/**
	 * A plain id is valid when its stylesheet exists in the release and not when it does not.
	 *
	 * @spec openspec/specs/token-sets/spec.md#scenario-validation-checks-actual-file-existence
	 *
	 * @return void
	 */
	public function testAPlainIdIsValidOnlyWhenItsStylesheetExists(): void {
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$store->method('exists')->willReturn(false);
		file_put_contents($this->appDir . '/css/tokens/utrecht.css', ":root {\n  --nldesign-color-primary: #000000;\n}\n");

		$service = $this->service(store: $store);

		$this->assertTrue(condition: $service->isValidTokenSet(tokenSetId: 'utrecht'));
		$this->assertFalse(condition: $service->isValidTokenSet(tokenSetId: 'atlantis'));
	}//end testAPlainIdIsValidOnlyWhenItsStylesheetExists()

	/**
	 * The service over the empty release and the given store.
	 *
	 * @param RuntimeFileStore $store The runtime store.
	 *
	 * @return TokenSetService
	 */
	private function service(RuntimeFileStore $store): TokenSetService {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnArgument(2);
		$cacheFactory = $this->createMock(originalClassName: ICacheFactory::class);
		$cacheFactory->method('createDistributed')->willReturn($this->createMock(originalClassName: ICache::class));
		$cacheFactory->method('createLocal')->willReturn($this->createMock(originalClassName: ICache::class));
		$parser = new CssParserService();

		return new TokenSetService(
			setFiles: new TokenSetFiles(appManager: $appManager, store: $store),
			runtime: new TokenSetRuntime(config: $config, cacheFactory: $cacheFactory, logger: $this->createMock(originalClassName: LoggerInterface::class)),
			audits: new TokenSetAudits(
				audit: new ShippedTokenSetAuditService(contrast: new ContrastService(), parser: $parser),
				vocabularyAudit: new TokenSetVocabularyAuditService(parser: $parser)
			)
		);
	}//end service()
}//end class
