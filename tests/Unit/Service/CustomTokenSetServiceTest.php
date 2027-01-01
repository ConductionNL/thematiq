<?php

/**
 * Unit tests for CustomTokenSetService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\NewCustomTokenSet;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * Unit tests for the custom token set storage/lifecycle service.
 *
 * Covers tasks.md#task-5.4: slug derivation, collision (409), delete-active
 * fallback, and manifest round-trip. Uses a real temp directory as the app
 * path so the atomic file write/rename is exercised end-to-end.
 */
class CustomTokenSetServiceTest extends TestCase {

	/**
	 * The temp app directory standing in for the nldesign app path.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * In-memory appconfig store: key => value.
	 *
	 * @var array<string, string>
	 */
	private array $appConfig = [];

	/**
	 * The service under test.
	 *
	 * @var CustomTokenSetService
	 */
	private CustomTokenSetService $service;

	/**
	 * Set up a temp app dir + mocked config before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/nldesign-test-' . uniqid();
		mkdir($this->appDir . '/css/tokens', 0777, true);

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->appConfig[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->appConfig[$key] = $value;
			}
		);

		$this->service = new CustomTokenSetService(
			store: new DirectoryRuntimeFileStore(root: $appManager->getAppPath('thematiq')),
			config: $config,
			validator: new CustomTokenSetValidator(),
			contrast: new ContrastService(),
			darkPalette: new DarkPaletteService(
				contrast: new ContrastService(),
				parser: new CssParserService(),
				appManager: $appManager,
				logger: $this->createMock(type: LoggerInterface::class)
			)
		);
	}//end setUp()

	/**
	 * Remove the temp app dir after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$this->rrmdir(dir: $this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Recursively remove a directory tree.
	 *
	 * @param string $dir The directory to remove.
	 *
	 * @return void
	 */
	private function rrmdir(string $dir): void {
		if (is_dir($dir) === false) {
			return;
		}

		foreach (scandir($dir) as $entry) {
			if ($entry === '.' || $entry === '..') {
				continue;
			}

			$path = $dir . '/' . $entry;
			if (is_dir($path) === true) {
				$this->rrmdir(dir: $path);
			} else {
				unlink($path);
			}
		}

		rmdir($dir);
	}//end rrmdir()

	/**
	 * Slug derivation lowercases, hyphenates and caps at 64 chars.
	 *
	 * @return void
	 */
	public function testSlugify(): void {
		$this->assertSame(expected: 'gemeente-voorbeeld', actual: $this->service->slugify(name: 'Gemeente Voorbeeld'));
		$this->assertSame(expected: 'gemeente-amsterdam', actual: $this->service->slugify(name: '  Gemeente   Amsterdam!!  '));
		$this->assertSame(expected: '', actual: $this->service->slugify(name: '!!!'));
		$this->assertLessThanOrEqual(maximum: 64, actual: strlen($this->service->slugify(name: str_repeat('a', 200))));
	}//end testSlugify()

	/**
	 * Storing writes the canonical CSS file and persists a manifest entry.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-uploaded-set-participates-in-theming-sync
	 */
	public function testStoreWritesFileAndManifest(): void {
		$result = $this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => [
						'--nldesign-color-primary' => '#007bc7',
						'--nldesign-color-primary-text' => '#ffffff',
					],
				]
			)
		);

		$this->assertSame(expected: 'custom-gemeente-voorbeeld', actual: $result['id']);

		$path = $this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css';
		$this->assertFileExists(filename: $path);
		$this->assertStringContainsString(needle: '--nldesign-color-primary: #007bc7;', haystack: file_get_contents($path));

		$manifest = $this->service->getManifest();
		$this->assertArrayHasKey(key: 'custom-gemeente-voorbeeld', array: $manifest);
		$this->assertSame(expected: 'Gemeente Voorbeeld', actual: $manifest['custom-gemeente-voorbeeld']['name']);
		// Derived theming.
		$this->assertSame(expected: '#007bc7', actual: $manifest['custom-gemeente-voorbeeld']['theming']['primary_color']);
	}//end testStoreWritesFileAndManifest()

	/**
	 * Scenario: Shipped set ids can never be shadowed. A custom set named
	 * like the shipped `utrecht` gets the id `custom-utrecht` and writes
	 * css/tokens/custom-utrecht.css only.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-shipped-set-ids-can-never-be-shadowed
	 */
	public function testAShippedNameIsStoredUnderTheCustomPrefix(): void {
		$result = $this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Utrecht',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#cc0000'],
				]
			)
		);

		$this->assertSame(expected: 'custom-utrecht', actual: $result['id']);
		$this->assertFileExists(filename: $this->appDir . '/css/tokens/custom-utrecht.css');
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/utrecht.css');
		$written = glob($this->appDir . '/css/tokens/*.css');
		$this->assertSame(expected: [$this->appDir . '/css/tokens/custom-utrecht.css'], actual: $written);
		$this->assertTrue(condition: $this->service->isCustomId(id: $result['id']));
	}//end testAShippedNameIsStoredUnderTheCustomPrefix()

	/**
	 * Scenario: A smuggled second declaration never reaches the served file. The
	 * fragment after the semicolon is not a custom property, so the parser drops
	 * it and the stored file carries the primary as `red` and nothing else.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-smuggled-second-declaration-never-reaches-the-served-file
	 */
	public function testASmuggledSecondDeclarationNeverReachesTheServedFile(): void {
		$css = ':root { --nldesign-color-primary: red; background: url(https://evil.example/x.png); }';
		$declarations = (new CssParserService())->parseRootBlock(css: $css);

		$result = $this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => $declarations,
				]
			)
		);

		$served = (string)file_get_contents($this->appDir . '/css/tokens/' . $result['id'] . '.css');
		$this->assertStringContainsString(needle: '--nldesign-color-primary: red;', haystack: $served);
		$this->assertStringNotContainsString(needle: 'background', haystack: $served);
		$this->assertStringNotContainsString(needle: 'evil.example', haystack: $served);
	}//end testASmuggledSecondDeclarationNeverReachesTheServedFile()

	/**
	 * A DTCG import's declared package version is persisted verbatim in the
	 * manifest and returned by list().
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-declared-package-version-is-recorded-and-listed
	 */
	public function testStorePersistsDeclaredVersion(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
					'version' => '2.3.1',
				]
			)
		);

		$manifest = $this->service->getManifest();
		$this->assertSame(expected: '2.3.1', actual: $manifest['custom-gemeente-voorbeeld']['version']);

		$listed = $this->service->list();
		$this->assertSame(expected: '2.3.1', actual: $listed[0]['version']);
	}//end testStorePersistsDeclaredVersion()

	/**
	 * Absent a declared version, the manifest entry never fabricates one.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-version-less-package-stores-no-fabricated-version
	 */
	public function testStoreWithoutVersionOmitsVersionKey(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);

		$manifest = $this->service->getManifest();
		$this->assertArrayNotHasKey(key: 'version', array: $manifest['custom-gemeente-voorbeeld']);
	}//end testStoreWithoutVersionOmitsVersionKey()

	/**
	 * DTCG `$deprecated` import warnings are persisted apart from the
	 * pre-existing WCAG contrast `warnings` key and exposed via list().
	 *
	 * @return void
	 */
	public function testStorePersistsImportWarningsSeparatelyFromContrastWarnings(): void {
		$result = $this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
					'importWarnings' => [['path' => 'color.primary', 'message' => 'Use color.brand.primary instead']],
				]
			)
		);

		// The store() result's `warnings` key remains the contrast warnings.
		$this->assertSame(expected: [], actual: $result['warnings']);

		$manifest = $this->service->getManifest();
		$this->assertSame(
			expected: [['path' => 'color.primary', 'message' => 'Use color.brand.primary instead']],
			actual: $manifest['custom-gemeente-voorbeeld']['importWarnings']
		);
		$this->assertSame(expected: [], actual: $manifest['custom-gemeente-voorbeeld']['warnings']);

		$listed = $this->service->list();
		$this->assertSame(
			expected: [['path' => 'color.primary', 'message' => 'Use color.brand.primary instead']],
			actual: $listed[0]['importWarnings']
		);
	}//end testStorePersistsImportWarningsSeparatelyFromContrastWarnings()

	/**
	 * Storing the same display name twice is a 409 collision.
	 *
	 * @return void
	 */
	public function testStoreCollisionThrows409(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);

		$this->expectException(exception: RuntimeException::class);
		$this->expectExceptionCode(code: 409);
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#000000'],
				]
			)
		);
	}//end testStoreCollisionThrows409()

	/**
	 * A colliding upload is refused and the stored set is not touched.
	 *
	 * @return void
	 */
	public function testStoreCollisionLeavesTheExistingFileUnmodified(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);
		$path = $this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css';
		$before = file_get_contents($path);

		try {
			$this->service->store(
				set: new NewCustomTokenSet(
					fields: [
						'displayName' => 'Gemeente Voorbeeld',
						'description' => '',
						'declarations' => ['--nldesign-color-primary' => '#000000'],
					]
				)
			);
			$this->fail(message: 'The colliding store must be refused.');
		} catch (RuntimeException $e) {
			$this->assertSame(expected: 409, actual: $e->getCode());
		}

		$this->assertSame(expected: $before, actual: file_get_contents($path));
	}//end testStoreCollisionLeavesTheExistingFileUnmodified()

	/**
	 * An all-symbol name (empty slug) is a 422.
	 *
	 * @return void
	 */
	public function testStoreEmptySlugThrows422(): void {
		$this->expectException(exception: RuntimeException::class);
		$this->expectExceptionCode(code: 422);
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => '!!!',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);
	}//end testStoreEmptySlugThrows422()

	/**
	 * A low-contrast upload persists a contrast warning in the manifest.
	 *
	 * @return void
	 */
	public function testStorePersistsContrastWarning(): void {
		$result = $this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Low Contrast',
					'description' => '',
					'declarations' => [
						'--nldesign-color-primary' => '#ffffff',
						'--nldesign-color-primary-text' => '#cccccc',
					],
				]
			)
		);

		$this->assertNotEmpty(actual: $result['warnings']);
		$manifest = $this->service->getManifest();
		$this->assertNotEmpty(actual: $manifest['custom-low-contrast']['warnings']);
	}//end testStorePersistsContrastWarning()

	/**
	 * Deleting a set removes the file and the manifest entry.
	 *
	 * @return void
	 */
	public function testDeleteRemovesFileAndManifest(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);
		$path = $this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css';
		$this->assertFileExists(filename: $path);

		$this->assertTrue(condition: $this->service->delete(id: 'custom-gemeente-voorbeeld'));
		$this->assertFileDoesNotExist(filename: $path);
		$this->assertArrayNotHasKey(key: 'custom-gemeente-voorbeeld', array: $this->service->getManifest());
	}//end testDeleteRemovesFileAndManifest()

	/**
	 * Deleting the active set resets the active token_set to nextcloud.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-deleting-the-active-set-falls-back-to-nextcloud
	 */
	public function testDeleteActiveSetFallsBackToNextcloud(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);
		$this->appConfig['token_set'] = 'custom-gemeente-voorbeeld';

		$this->service->delete(id: 'custom-gemeente-voorbeeld');

		$this->assertSame(expected: 'nextcloud', actual: $this->appConfig['token_set']);
	}//end testDeleteActiveSetFallsBackToNextcloud()

	/**
	 * A manifest entry whose CSS file is already gone is still dropped and the
	 * delete reports true; a file without a manifest entry is removed too.
	 *
	 * @return void
	 */
	public function testDeleteRemovesWhicheverHalfIsLeft(): void {
		$fields = [
			'displayName' => 'Gemeente Voorbeeld',
			'description' => '',
			'declarations' => ['--nldesign-color-primary' => '#007bc7'],
		];
		$this->service->store(set: new NewCustomTokenSet(fields: $fields));
		$path = $this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css';

		unlink($path);
		$this->assertTrue(condition: $this->service->delete(id: 'custom-gemeente-voorbeeld'));
		$this->assertArrayNotHasKey(key: 'custom-gemeente-voorbeeld', array: $this->service->getManifest());

		$this->service->store(set: new NewCustomTokenSet(fields: $fields));
		file_put_contents($this->appDir . '/css/tokens/custom-stray.css', ':root{}');
		$this->assertTrue(condition: $this->service->delete(id: 'custom-stray'));
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/custom-stray.css');
		$this->assertArrayHasKey(key: 'custom-gemeente-voorbeeld', array: $this->service->getManifest());
	}//end testDeleteRemovesWhicheverHalfIsLeft()

	/**
	 * A non-custom id is never deletable (path-traversal guard).
	 *
	 * @return void
	 */
	public function testDeleteRejectsNonCustomId(): void {
		$this->assertFalse(condition: $this->service->delete(id: 'utrecht'));
		$this->assertFalse(condition: $this->service->delete(id: '../../../etc/passwd'));
	}//end testDeleteRejectsNonCustomId()

	/**
	 * list() drops manifest entries whose CSS file no longer exists.
	 *
	 * @return void
	 */
	public function testListDropsManifestEntryWithoutFile(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);
		// Delete the file behind the service's back, leaving a stale manifest entry.
		unlink($this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css');

		$this->assertSame(expected: [], actual: $this->service->list());
	}//end testListDropsManifestEntryWithoutFile()

	/**
	 * isCustomId only accepts the prefixed slug charset.
	 *
	 * @return void
	 */
	public function testIsCustomId(): void {
		$this->assertTrue(condition: $this->service->isCustomId(id: 'custom-gemeente-voorbeeld'));
		$this->assertFalse(condition: $this->service->isCustomId(id: 'utrecht'));
		$this->assertFalse(condition: $this->service->isCustomId(id: 'custom-../x'));
		$this->assertFalse(condition: $this->service->isCustomId(id: 'custom-UPPER'));
	}//end testIsCustomId()

	/**
	 * Kept dark values are written even when making the dark variant again fails, and the failure is swallowed.
	 *
	 * @return void
	 */
	public function testKeepDarkValuesSurvivesADarkVariantFailure(): void {
		$darkPalette = $this->createMock(type: DarkPaletteService::class);
		$darkPalette->expects($this->once())->method('generateAndWrite')
			->with('custom-acme', true)
			->willThrowException(new RuntimeException('no dark variant'));
		$service = new CustomTokenSetService(
			store: new DirectoryRuntimeFileStore(root: $this->appDir),
			config: $this->createMock(type: IConfig::class),
			validator: new CustomTokenSetValidator(),
			contrast: new ContrastService(),
			darkPalette: $darkPalette
		);

		$service->keepDarkValues(id: 'custom-acme', declarations: ['--color-primary' => '#ffffff']);

		$this->assertSame(
			expected: ":root {\n\t--color-primary: #ffffff;\n}\n",
			actual: file_get_contents($this->appDir . '/css/tokens/dark-pins/custom-acme.css')
		);
	}//end testKeepDarkValuesSurvivesADarkVariantFailure()

	/**
	 * The raw content of a shipped (non-custom) id is never served.
	 *
	 * @return void
	 */
	public function testGetRawContentRefusesANonCustomId(): void {
		file_put_contents($this->appDir . '/css/tokens/rijkshuisstijl.css', ':root { --a: #fff; }');

		$this->assertNull(actual: $this->service->getRawContent(id: 'rijkshuisstijl'));
		$this->assertNull(actual: $this->service->getRawContent(id: '../css/tokens/rijkshuisstijl'));
	}//end testGetRawContentRefusesANonCustomId()

	/**
	 * Deleting an inactive set removes its file, manifest entry and listing, and no other set.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-admin-deletes-an-inactive-custom-set
	 */
	public function testDeletingAnInactiveSetRemovesOnlyThatSetFromDiskManifestAndList(): void {
		foreach (['Gemeente Voorbeeld', 'Midden Delfland'] as $name) {
			$this->service->store(
				set: new NewCustomTokenSet(
					fields: [
						'displayName' => $name,
						'description' => '',
						'declarations' => ['--nldesign-color-primary' => '#007bc7'],
					]
				)
			);
		}

		$this->assertTrue(condition: $this->service->delete(id: 'custom-gemeente-voorbeeld'));

		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css');
		$this->assertFileExists(filename: $this->appDir . '/css/tokens/custom-midden-delfland.css');
		$this->assertSame(
			expected: ['custom-midden-delfland'],
			actual: array_keys(array: $this->service->getManifest())
		);
		$this->assertSame(
			expected: ['custom-midden-delfland'],
			actual: array_column(array: $this->service->list(), column_key: 'id')
		);
	}//end testDeletingAnInactiveSetRemovesOnlyThatSetFromDiskManifestAndList()

	/**
	 * A stored set is served under its own file name, byte for byte as stored.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-admin-downloads-an-uploaded-set
	 */
	public function testAStoredSetIsServedByteIdenticalUnderItsOwnFileName(): void {
		$this->service->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#007bc7'],
				]
			)
		);

		$path = $this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css';
		$this->assertFileExists(filename: $path);
		$served = $this->service->getRawContent(id: 'custom-gemeente-voorbeeld');
		$this->assertSame(expected: file_get_contents(filename: $path), actual: $served);
		$this->assertStringContainsString(needle: '--nldesign-color-primary', haystack: (string)$served);
	}//end testAStoredSetIsServedByteIdenticalUnderItsOwnFileName()
}//end class
