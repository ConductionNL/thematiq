<?php

/**
 * Runtime files: the name policy, both stores and the locator.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use InvalidArgumentException;
use OCA\Thematiq\Service\RuntimeFile\AppDataRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileNames;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Tests\Unit\Support\FileList;
use OCP\App\IAppManager;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFile;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\ITempManager;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * What thematiq writes at runtime goes to a store, never to its app directory,
 * and every reader finds it through one locator.
 */
class RuntimeFileStorageTest extends TestCase {

	/**
	 * The app dir.
	 *
	 * @var string
	 */
	private string $appDir;
	/**
	 * The store dir.
	 *
	 * @var string
	 */
	private string $storeDir;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$base = sys_get_temp_dir() . '/thematiq-runtime-' . bin2hex(random_bytes(4));
		$this->appDir = $base . '/app';
		$this->storeDir = $base . '/store';
		mkdir($this->appDir . '/css/tokens/dark', 0777, true);
		mkdir($this->appDir . '/img/logos', 0777, true);
		mkdir($this->storeDir, 0777, true);
		file_put_contents($this->appDir . '/token-sets.json', json_encode([['id' => 'utrecht'], ['id' => 'nextcloud']]));
		file_put_contents($this->appDir . '/css/tokens/utrecht.css', ':root { --nldesign-color-primary: #24578f; }');
		file_put_contents($this->appDir . '/img/logos/utrecht.svg', '<svg/>');
	}//end setUp()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$this->remove(path: dirname($this->appDir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * TestCase::remove(), as this test double answers it.
	 *
	 * @param string $path The path.
	 * @return void
	 */
	private function remove(string $path): void {
		if (is_dir($path) === true) {
			foreach (FileList::entries(directory: $path) as $entry) {
				if ($entry !== '.' && $entry !== '..') {
					$this->remove(path: $path . '/' . $entry);
				}
			}

			rmdir($path);
			return;
		}

		if (is_file($path) === true) {
			unlink($path);
		}
	}//end remove()

	/**
	 * TestCase::locator(), as this test double answers it.
	 *
	 * @return RuntimeFileLocator
	 */
	private function locator(): RuntimeFileLocator {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$urls = $this->createMock(type: IURLGenerator::class);
		$urls->method('linkTo')->willReturnCallback(static fn (string $app, string $file): string => '/custom_apps/' . $app . '/' . $file);
		$urls->method('linkToRoute')->willReturnCallback(static fn (string $route, array $args): string => '/index.php/apps/thematiq/runtime/' . $args['name']);
		$temp = $this->createMock(type: ITempManager::class);
		$temp->method('getTemporaryFile')->willReturnCallback(fn (string $postfix): string => $this->storeDir . '/tmp' . bin2hex(random_bytes(3)) . $postfix);

		return new RuntimeFileLocator(
			appManager: $appManager,
			store: new DirectoryRuntimeFileStore(root: $this->storeDir),
			urlGenerator: $urls,
			tempManager: $temp
		);
	}//end locator()

	/**
	 * @return array<string, array{0: string, 1: bool}>
	 */
	public static function names(): array {
		return [
			'shared overrides' => ['css/custom-overrides.css', true],
			'per-set overrides' => ['css/custom-overrides-nextcloud.css', true],
			'custom css' => ['css/custom-css.css', true],
			'uploaded set' => ['css/tokens/gemeente-voorbeeld.css', true],
			'its dark variant' => ['css/tokens/dark/gemeente-voorbeeld.css', true],
			'captured logo' => ['img/logos/utrecht-captured-logoheader.png', true],
			'captured background' => ['img/backgrounds/utrecht-captured-background.jpg', true],
			'captured favicon' => ['img/logos/utrecht-captured-favicon.ico', true],
			'traversal' => ['css/tokens/../../config/config.php', false],
			'absolute' => ['/etc/passwd', false],
			'other directory' => ['lib/Service/Foo.php', false],
			'php in tokens' => ['css/tokens/evil.php', false],
			'upper case' => ['css/tokens/Utrecht.css', false],
			'leading dash' => ['css/tokens/-x.css', false],
			'empty' => ['', false],
		];
	}//end names()

	/**
	 * @param string $name The name.
	 * @param bool $allowed Whether the name is an allowed runtime file name.
	 *
	 * @return void
	 */
	#[DataProvider('names')]
	public function testOnlyRuntimeNamesAreAllowed(string $name, bool $allowed): void {
		$this->assertSame(expected: $allowed, actual: (new RuntimeFileNames())->isAllowed($name), message: $name);
	}//end testOnlyRuntimeNamesAreAllowed()

	/**
	 * The store refuses a name outside the set.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-an-unknown-name-is-refused
	 */
	public function testTheStoreRefusesANameOutsideTheSet(): void {
		$this->expectException(exception: InvalidArgumentException::class);
		(new DirectoryRuntimeFileStore(root: $this->storeDir))->write('css/tokens/../../config/config.php', 'x');
	}//end testTheStoreRefusesANameOutsideTheSet()

	/**
	 * The directory store round trips and revises on change.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-a-change-gets-a-new-url
	 */
	public function testTheDirectoryStoreRoundTripsAndRevisesOnChange(): void {
		$store = new DirectoryRuntimeFileStore(root: $this->storeDir);
		$this->assertNull(actual: $store->read('css/custom-css.css'));
		$this->assertSame(expected: '', actual: $store->revision('css/custom-css.css'));

		$store->write('css/custom-css.css', 'a { color: red; }');
		$first = $store->revision('css/custom-css.css');
		$this->assertSame(expected: 'a { color: red; }', actual: $store->read('css/custom-css.css'));

		$store->write('css/custom-css.css', 'a { color: blue; }');
		$this->assertNotSame(expected: $first, actual: $store->revision('css/custom-css.css'));

		$store->write('css/tokens/dark/x.css', ':root {}');
		$this->assertSame(expected: ['css/tokens/dark/x.css'], actual: $store->listDirectory('css/tokens/dark'));

		$store->delete('css/custom-css.css');
		$store->delete('css/custom-css.css');
		$this->assertFalse(condition: $store->exists('css/custom-css.css'));
	}//end testTheDirectoryStoreRoundTripsAndRevisesOnChange()

	/**
	 * A shipped set is read from the release even when the store holds the same name.
	 *
	 * @return void
	 */
	public function testAShippedSetIsReadFromTheReleaseEvenWhenTheStoreHoldsTheSameName(): void {
		$locator = $this->locator();
		$locator->store()->write('css/tokens/utrecht.css', ':root { --nldesign-color-primary: red; }');

		$this->assertTrue(condition: $locator->isProtected('css/tokens/utrecht.css'));
		$this->assertTrue(condition: $locator->isProtected('css/tokens/dark/utrecht.css'));
		$this->assertTrue(condition: $locator->isProtected('img/logos/utrecht.svg'));
		$this->assertStringContainsString(needle: '#24578f', haystack: (string)$locator->read('css/tokens/utrecht.css'));
		$this->assertSame(expected: '/custom_apps/thematiq/css/tokens/utrecht.css', actual: $locator->url('css/tokens/utrecht.css'));
		$this->assertSame(expected: ['css/tokens/utrecht.css'], actual: $locator->listDirectory('css/tokens', '.css'));
	}//end testAShippedSetIsReadFromTheReleaseEvenWhenTheStoreHoldsTheSameName()

	/**
	 * An uploaded set is read from the store and served by route.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-an-uploaded-logo-is-shown
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-an-uploaded-set-is-stored-in-app-data
	 */
	public function testAnUploadedSetIsReadFromTheStoreAndServedByRoute(): void {
		$locator = $this->locator();
		$locator->store()->write('css/tokens/gemeente-voorbeeld.css', ':root {}');

		$this->assertFalse(condition: $locator->isProtected('css/tokens/gemeente-voorbeeld.css'));
		$this->assertSame(expected: ':root {}', actual: $locator->read('css/tokens/gemeente-voorbeeld.css'));
		$this->assertStringStartsWith(
			prefix: '/index.php/apps/thematiq/runtime/css/tokens/gemeente-voorbeeld.css?v=',
			string: (string)$locator->url('css/tokens/gemeente-voorbeeld.css')
		);
		$this->assertSame(
			expected: ['css/tokens/gemeente-voorbeeld.css', 'css/tokens/utrecht.css'],
			actual: $locator->listDirectory('css/tokens', '.css')
		);
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/gemeente-voorbeeld.css');
	}//end testAnUploadedSetIsReadFromTheStoreAndServedByRoute()

	/**
	 * The store wins over a stale app directory copy of a runtime file.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-overrides-survive-an-app-update
	 */
	public function testTheStoreWinsOverAStaleAppDirectoryCopyOfARuntimeFile(): void {
		// An older install whose copy could not be moved: saves go to the store,
		// so reads must too, or every save would silently stop applying.
		file_put_contents($this->appDir . '/css/custom-overrides.css', ':root { --color-primary: stale; }');
		$locator = $this->locator();
		$this->assertStringContainsString(needle: 'stale', haystack: (string)$locator->read('css/custom-overrides.css'));

		$locator->store()->write('css/custom-overrides.css', ':root { --color-primary: fresh; }');
		$this->assertStringContainsString(needle: 'fresh', haystack: (string)$locator->read('css/custom-overrides.css'));
		$this->assertStringStartsWith(prefix: '/index.php/apps/thematiq/runtime/', string: (string)$locator->url('css/custom-overrides.css'));
	}//end testTheStoreWinsOverAStaleAppDirectoryCopyOfARuntimeFile()

	/**
	 * A local path of a runtime image is a temporary copy.
	 *
	 * @return void
	 */
	public function testALocalPathOfARuntimeImageIsATemporaryCopy(): void {
		$locator = $this->locator();
		$locator->store()->write('img/backgrounds/utrecht-captured-background.jpg', 'JPEGDATA');

		$path = (string)$locator->localPath('img/backgrounds/utrecht-captured-background.jpg');
		$this->assertStringEndsWith(suffix: '.jpg', string: $path);
		$this->assertSame(expected: 'JPEGDATA', actual: file_get_contents($path));
		$this->assertStringStartsNotWith(prefix: $this->appDir, string: $path);
		$this->assertNull(actual: $locator->localPath('img/backgrounds/missing.jpg'));
	}//end testALocalPathOfARuntimeImageIsATemporaryCopy()

	/**
	 * The app data store uses one flat folder per directory.
	 *
	 * @return void
	 */
	public function testTheAppDataStoreUsesOneFlatFolderPerDirectory(): void {
		$file = $this->createMock(type: ISimpleFile::class);
		$file->method('getContent')->willReturn('dark css');
		$folder = $this->createMock(type: ISimpleFolder::class);
		$folder->method('getFile')->with('example.css')->willReturn($file);
		$folder->method('fileExists')->with('example.css')->willReturn(true);
		$appData = $this->createMock(type: IAppData::class);
		$appData->method('getFolder')->with('css-tokens-dark')->willReturn($folder);

		$store = new AppDataRuntimeFileStore(appData: $appData);
		$this->assertSame(expected: 'dark css', actual: $store->read('css/tokens/dark/example.css'));
		$this->assertTrue(condition: $store->exists('css/tokens/dark/example.css'));
	}//end testTheAppDataStoreUsesOneFlatFolderPerDirectory()

	/**
	 * The app data store creates its folder on first write.
	 *
	 * @return void
	 */
	public function testTheAppDataStoreCreatesItsFolderOnFirstWrite(): void {
		$folder = $this->createMock(type: ISimpleFolder::class);
		$folder->method('fileExists')->willReturn(false);
		$folder->expects($this->once())->method('newFile')->with('custom-css.css', 'a {}');
		$appData = $this->createMock(type: IAppData::class);
		$appData->method('getFolder')->willThrowException(new NotFoundException());
		$appData->expects($this->once())->method('newFolder')->with('css')->willReturn($folder);

		(new AppDataRuntimeFileStore(appData: $appData))->write('css/custom-css.css', 'a {}');
	}//end testTheAppDataStoreCreatesItsFolderOnFirstWrite()

	/**
	 * A missing app data file reads as absent.
	 *
	 * @return void
	 */
	public function testAMissingAppDataFileReadsAsAbsent(): void {
		$appData = $this->createMock(type: IAppData::class);
		$appData->method('getFolder')->willThrowException(new NotFoundException());

		$store = new AppDataRuntimeFileStore(appData: $appData);
		$this->assertNull(actual: $store->read('css/custom-css.css'));
		$this->assertFalse(condition: $store->exists('css/custom-css.css'));
		$this->assertSame(expected: '', actual: $store->revision('css/custom-css.css'));
		$this->assertSame(expected: [], actual: $store->listDirectory('css/tokens'));
	}//end testAMissingAppDataFileReadsAsAbsent()

	/**
	 * A shipped file's local path is its own; a listing without a suffix keeps every name once, sorted.
	 *
	 * @return void
	 */
	public function testAShippedLocalPathAndAnUnfilteredListing(): void {
		$locator = $this->locator();
		file_put_contents($this->appDir . '/css/tokens/nextcloud.css', ':root {}');
		file_put_contents($this->appDir . '/css/tokens/gemeente-a.css', 'stale');
		$locator->store()->write('css/tokens/gemeente-a.css', ':root {}');
		$locator->store()->write('css/tokens/gemeente-b.css', ':root {}');
		$locator->store()->write('css/tokens/nextcloud.css', 'shadow');

		$this->assertSame(expected: $this->appDir . '/css/tokens/utrecht.css', actual: $locator->localPath('/css/tokens/utrecht.css'));
		$this->assertSame(
			expected: ['css/tokens/gemeente-a.css', 'css/tokens/gemeente-b.css', 'css/tokens/nextcloud.css', 'css/tokens/utrecht.css'],
			actual: $locator->listDirectory('/css/tokens/')
		);
		$this->assertSame(expected: [], actual: $locator->listDirectory('css/nowhere', '.css'));
	}//end testAShippedLocalPathAndAnUnfilteredListing()

	/**
	 * A name that climbs out of the app directory has no local path, even when the file exists.
	 *
	 * @return void
	 */
	public function testALocalPathOutsideTheAppDirectoryIsRefused(): void {
		$locator = $this->locator();
		file_put_contents(dirname($this->appDir) . '/outside.png', 'png');

		$this->assertNull(actual: $locator->localPath('../outside.png'));
		$this->assertNull(actual: $locator->localPath('img/../../outside.png'));
	}//end testALocalPathOutsideTheAppDirectoryIsRefused()

	/**
	 * Only a shipped set's stylesheet, dark variant or logo is protected, with or without a leading slash.
	 *
	 * @return void
	 */
	public function testOnlyAShippedSetsFilesAreProtected(): void {
		$locator = $this->locator();
		$this->assertTrue(condition: $locator->isProtected('/css/tokens/utrecht.css'));
		$this->assertTrue(condition: $locator->isProtected('/img/logos/utrecht.png'));
		$this->assertFalse(condition: $locator->isProtected('img/logos/gemeente-voorbeeld.svg'));
		$this->assertFalse(condition: $locator->isProtected('css/tokens/dark/sub/utrecht.css'));
		$this->assertFalse(condition: $locator->isProtected('css/custom-overrides.css'));
		$this->assertFalse(condition: $locator->isProtected('img/logos/utrecht'));
	}//end testOnlyAShippedSetsFilesAreProtected()

	/**
	 * A manifest that is not a list protects nothing; an entry without an id is skipped.
	 *
	 * @return void
	 */
	public function testAnUnusableManifestProtectsNothing(): void {
		file_put_contents($this->appDir . '/token-sets.json', '"nope"');
		$this->assertFalse(condition: $this->locator()->isProtected('css/tokens/utrecht.css'));

		file_put_contents($this->appDir . '/token-sets.json', json_encode(['x', ['name' => 'no id'], ['id' => 7]]));
		$locator = $this->locator();
		$this->assertTrue(condition: $locator->isProtected('img/logos/7.png'));
		$this->assertFalse(condition: $locator->isProtected('img/logos/utrecht.svg'));

		unlink($this->appDir . '/token-sets.json');
		$this->assertFalse(condition: $this->locator()->isProtected('css/tokens/utrecht.css'));
	}//end testAnUnusableManifestProtectsNothing()

	/**
	 * A temporary copy keeps the extension, and one that cannot be made throws.
	 *
	 * @return void
	 */
	public function testATemporaryCopyThatCannotBeMadeThrows(): void {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$postfixes = [];
		$temp = $this->createMock(type: ITempManager::class);
		$temp->method('getTemporaryFile')->willReturnCallback(
			function (string $postfix) use (&$postfixes) {
				$postfixes[] = $postfix;
				return false;
			}
		);
		$locator = new RuntimeFileLocator(
			appManager: $appManager,
			store: new DirectoryRuntimeFileStore(root: $this->storeDir),
			urlGenerator: $this->createMock(type: IURLGenerator::class),
			tempManager: $temp
		);
		$locator->store()->write('img/backgrounds/utrecht-captured-background.jpg', 'JPEGDATA');

		try {
			$locator->localPath('img/backgrounds/utrecht-captured-background.jpg');
			$this->fail(message: 'a failed temporary copy was not refused');
		} catch (\RuntimeException $e) {
			$this->assertSame(expected: 'Could not make a temporary copy of img/backgrounds/utrecht-captured-background.jpg', actual: $e->getMessage());
		}

		$this->assertSame(expected: ['.jpg'], actual: $postfixes);
	}//end testATemporaryCopyThatCannotBeMadeThrows()
	/**
	 * A name neither stored nor shipped has no URL.
	 *
	 * @return void
	 */
	public function testANameNeitherStoredNorShippedHasNoUrl(): void {
		$this->assertNull(actual: $this->locator()->url('css/tokens/gemeente-onbekend.css'));
		$this->assertSame(expected: '/custom_apps/thematiq/css/tokens/utrecht.css', actual: $this->locator()->url('css/tokens/utrecht.css'));
	}//end testANameNeitherStoredNorShippedHasNoUrl()

	/**
	 * A stored file that cannot be read back has no local path, and no temporary copy is made.
	 *
	 * @return void
	 */
	public function testAStoredFileThatCannotBeReadHasNoLocalPath(): void {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$store = $this->createMock(type: RuntimeFileStore::class);
		$store->method('exists')->willReturn(true);
		$store->expects($this->once())->method('read')->with('img/backgrounds/utrecht-captured-background.jpg')->willReturn(null);
		$temp = $this->createMock(type: ITempManager::class);
		$temp->expects($this->never())->method('getTemporaryFile');
		$locator = new RuntimeFileLocator(
			appManager: $appManager,
			store: $store,
			urlGenerator: $this->createMock(type: IURLGenerator::class),
			tempManager: $temp
		);

		$this->assertNull(actual: $locator->localPath('img/backgrounds/utrecht-captured-background.jpg'));
	}//end testAStoredFileThatCannotBeReadHasNoLocalPath()
}//end class
