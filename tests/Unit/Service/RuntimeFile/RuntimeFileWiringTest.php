<?php

/**
 * Runtime files end to end: nothing writes into the app directory, the route
 * serves only runtime files, and the repair step moves an older install's.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service\RuntimeFile;

use OCA\Thematiq\Controller\RuntimeFileController;
use OCA\Thematiq\Repair\MoveRuntimeFilesToAppData;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomCssService;
use OCA\Thematiq\Service\CustomCssValidator;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\NewCustomTokenSet;
use OCA\Thematiq\Service\OverridesStorage;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetRuntime;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Tests\Unit\Support\FileList;
use OCP\App\IAppManager;
use OCP\AppFramework\Http;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\IRequest;
use OCP\ITempManager;
use OCP\IURLGenerator;
use OCP\Migration\IOutput;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The change exists for one user-visible fact: an admin who uploads their own
 * house style no longer gets a code integrity warning. Nextcloud raises that
 * warning when the signed app directory differs from the release, so the
 * headline test hashes a copy of the app directory, runs every writer, and
 * hashes it again.
 */
class RuntimeFileWiringTest extends TestCase {

	/**
	 * The base.
	 *
	 * @var string
	 */
	private string $base;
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
	 * The store.
	 *
	 * @var DirectoryRuntimeFileStore
	 */
	private DirectoryRuntimeFileStore $store;
	/**
	 * The app manager.
	 *
	 * @var IAppManager
	 */
	private IAppManager $appManager;

	/** @var array<string, string> */
	private array $appValues = [];

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->base = sys_get_temp_dir() . '/thematiq-wiring-' . bin2hex(random_bytes(4));
		$this->appDir = $this->base . '/app';
		$this->storeDir = $this->base . '/store';
		$repo = \dirname(__DIR__, 4);
		foreach (['token-sets.json', 'css/systems/nldesign/defaults.css', 'css/tokens/utrecht.css', 'css/tokens/dark/utrecht.css', 'img/logos/utrecht.svg'] as $file) {
			@mkdir(\dirname($this->appDir . '/' . $file), 0777, true);
			copy($repo . '/' . $file, $this->appDir . '/' . $file);
		}

		mkdir($this->storeDir, 0777, true);
		$this->store = new DirectoryRuntimeFileStore(root: $this->storeDir);
		$this->appManager = $this->createMock(type: IAppManager::class);
		$this->appManager->method('getAppPath')->willReturn($this->appDir);
	}//end setUp()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$this->remove(path: $this->base);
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
		} elseif (is_file($path) === true) {
			unlink($path);
		}
	}//end remove()

	/**
	 * Every file under a directory, relative path => sha256.
	 *
	 * @param string $root The root.
	 *
	 * @return array<string, string>
	 */
	private function hashTree(string $root): array {
		$hashes = [];
		$iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS));
		foreach ($iterator as $file) {
			$hashes[substr($file->getPathname(), (strlen($root) + 1))] = hash_file('sha256', $file->getPathname());
		}

		ksort($hashes);

		return $hashes;
	}//end hashTree()

	/**
	 * TestCase::config(), as this test double answers it.
	 *
	 * @return IConfig
	 */
	private function config(): IConfig {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = ''): string => ($this->appValues[$app . '/' . $key] ?? (string)$default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->appValues[$app . '/' . $key] = (string)$value;
			}
		);

		return $config;
	}//end config()

	/**
	 * TestCase::darkPalette(), as this test double answers it.
	 *
	 * @return DarkPaletteService
	 */
	private function darkPalette(): DarkPaletteService {
		return new DarkPaletteService(
			contrast: new ContrastService(),
			parser: new CssParserService(),
			appManager: $this->appManager,
			logger: $this->createMock(type: LoggerInterface::class),
			store: $this->store
		);
	}//end darkPalette()

	/**
	 * TestCase::locator(), as this test double answers it.
	 *
	 * @return RuntimeFileLocator
	 */
	private function locator(): RuntimeFileLocator {
		$urls = $this->createMock(type: IURLGenerator::class);
		$urls->method('linkToRoute')->willReturnCallback(static fn (string $route, array $args): string => '/runtime/' . $args['name']);

		return new RuntimeFileLocator(
			appManager: $this->appManager,
			store: $this->store,
			urlGenerator: $urls,
			tempManager: $this->createMock(type: ITempManager::class)
		);
	}//end locator()

	/**
	 * A custom house style leaves the app directory unchanged.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-a-custom-house-style-leaves-the-directory-unchanged
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-an-uploaded-set-is-stored-in-app-data
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-overrides-survive-an-app-update
	 */
	public function testACustomHouseStyleLeavesTheAppDirectoryUnchanged(): void {
		$before = $this->hashTree(root: $this->appDir);
		$config = $this->config();
		$dark = $this->darkPalette();

		$sets = new CustomTokenSetService(
			store: $this->store,
			config: $config,
			validator: new CustomTokenSetValidator(),
			contrast: new ContrastService(),
			darkPalette: $dark
		);
		$stored = $sets->store(
			set: new NewCustomTokenSet(
				fields: [
					'displayName' => 'Gemeente Voorbeeld',
					'description' => '',
					'declarations' => ['--nldesign-color-primary' => '#24578f'],
					'css' => ':root { --nldesign-color-primary: #24578f; }',
					'logoAsset' => ['path' => 'logo.png', 'contents' => 'PNGDATA'],
				]
			)
		);
		$dark->generateAndWrite(setId: (string)$stored['id'], force: true);
		(new CustomOverridesService(
			storage: new OverridesStorage(
				store: $this->store,
				cssParser: new CssParserService(),
				darkPalette: $dark
			)
		))->write(tokens: ['--color-primary' => '#24578f']);
		$css = new CustomCssService(
			store: $this->store,
			appConfig: $this->createMock(type: IAppConfig::class),
			validator: new CustomCssValidator()
		);
		$this->assertSame(expected: [], actual: $css->write(css: '.header { color: red; }'));

		$this->assertSame(
			expected: $before,
			actual: $this->hashTree(root: $this->appDir),
			message: 'a writer changed, added or removed a file in the app directory'
		);
		$this->assertTrue(condition: $this->store->exists('css/tokens/' . $stored['id'] . '.css'));
		$this->assertTrue(condition: $this->store->exists('img/logos/' . $stored['id'] . '.png'));
		$this->assertTrue(condition: $this->store->exists('css/custom-overrides.css'));
		$this->assertTrue(condition: $this->store->exists(CustomCssService::FILE));
	}//end testACustomHouseStyleLeavesTheAppDirectoryUnchanged()

	/**
	 * An uploaded set is listed and valid.
	 *
	 * @return void
	 */
	public function testAnUploadedSetIsListedAndValid(): void {
		$this->store->write('css/tokens/custom-gemeente-voorbeeld.css', ':root {}');
		$this->appValues['thematiq/custom_token_sets'] = json_encode(['custom-gemeente-voorbeeld' => ['name' => 'Gemeente Voorbeeld']]);
		$service = new TokenSetService(
			setFiles: new TokenSetFiles(
				appManager: $this->appManager,
				store: $this->store
			),
			runtime: new TokenSetRuntime(
				config: $this->config(),
				cacheFactory: $this->createMock(type: \OCP\ICacheFactory::class),
				logger: $this->createMock(type: LoggerInterface::class)
			),
			audits: new TokenSetAudits(
				audit: $this->createMock(type: \OCA\Thematiq\Service\ShippedTokenSetAuditService::class),
				vocabularyAudit: $this->createMock(type: \OCA\Thematiq\Service\TokenSetVocabularyAuditService::class)
			)
		);

		$this->assertTrue(condition: $service->isValidTokenSet('custom-gemeente-voorbeeld'));
		$this->assertContains(needle: 'custom-gemeente-voorbeeld', haystack: array_column($service->getAvailableTokenSets(), 'id'));
		$this->assertContains(needle: 'utrecht', haystack: array_column($service->getAvailableTokenSets(), 'id'));
	}//end testAnUploadedSetIsListedAndValid()

	/**
	 * A shipped dark variant is never rewritten at runtime.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-forcing-regeneration-touches-only-uploaded-sets
	 */
	public function testAShippedDarkVariantIsNeverRewrittenAtRuntime(): void {
		$before = $this->hashTree(root: $this->appDir);
		$result = $this->darkPalette()->generateAndWrite(setId: 'utrecht', force: true);

		$this->assertSame(expected: 'shipped', actual: $result['reason']);
		$this->assertFalse(condition: $result['written']);
		$this->assertSame(expected: $before, actual: $this->hashTree(root: $this->appDir));
		$this->assertFalse(condition: $this->store->exists('css/tokens/dark/utrecht.css'));
	}//end testAShippedDarkVariantIsNeverRewrittenAtRuntime()

	/**
	 * An uploaded set gets its dark variant in the store.
	 *
	 * @return void
	 * @spec openspec/specs/dark-mode/spec.md#scenario-custom-set-upload-produces-a-dark-variant
	 */
	public function testAnUploadedSetGetsItsDarkVariantInTheStore(): void {
		$this->store->write('css/tokens/custom-gemeente-voorbeeld.css', ':root { --nldesign-color-primary: #24578f; }');
		$result = $this->darkPalette()->generateAndWrite(setId: 'custom-gemeente-voorbeeld');

		$this->assertTrue(condition: $result['written'], message: $result['reason']);
		$this->assertStringContainsString(
			needle: 'DarkPaletteService v' . DarkPaletteService::GENERATOR_VERSION,
			haystack: (string)$this->store->read('css/tokens/dark/custom-gemeente-voorbeeld.css')
		);
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/dark/custom-gemeente-voorbeeld.css');
	}//end testAnUploadedSetGetsItsDarkVariantInTheStore()

	/**
	 * The route serves a runtime file with a policy that runs nothing.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-an-uploaded-logo-is-shown
	 */
	public function testTheRouteServesARuntimeFileWithAPolicyThatRunsNothing(): void {
		$this->store->write('img/logos/custom-gemeente-voorbeeld.svg', '<svg><script>alert(1)</script></svg>');
		$controller = new RuntimeFileController(
			appName: 'thematiq',
			request: $this->createMock(type: IRequest::class),
			files: $this->locator()
		);

		$response = $controller->serve('img/logos/custom-gemeente-voorbeeld.svg');
		$this->assertSame(expected: Http::STATUS_OK, actual: $response->getStatus());
		// The response's own headers: Response::getHeaders() merges in request headers through
		// Server::get(), which needs a Nextcloud server.
		$headers = (new \ReflectionProperty(\OCP\AppFramework\Http\Response::class, 'headers'))->getValue($response);
		$this->assertSame(expected: 'image/svg+xml', actual: $headers['Content-Type']);
		$this->assertSame(expected: 'nosniff', actual: $headers['X-Content-Type-Options']);
		$this->assertStringContainsString(needle: 'immutable', haystack: $headers['Cache-Control']);
		$policy = $response->getContentSecurityPolicy()->buildPolicy();
		$this->assertStringContainsString(needle: "default-src 'none'", haystack: $policy);
		$this->assertStringNotContainsString(needle: 'script-src', haystack: str_replace("script-src 'none'", '', $policy));
	}//end testTheRouteServesARuntimeFileWithAPolicyThatRunsNothing()

	/**
	 * @return array<string, array{0: string}>
	 */
	public static function refusedNames(): array {
		return [
			'traversal' => ['css/tokens/../../config/config.php'],
			'absolute' => ['/etc/passwd'],
			'outside the set' => ['appinfo/info.xml'],
			'absent' => ['css/tokens/custom-missing.css'],
			'a shipped set, even when stored' => ['css/tokens/utrecht.css'],
		];
	}//end refusedNames()

	/**
	 * The route answers 404 for a name thematiq does not write: a traversal, an
	 * absolute path, a name outside the set, an absent file, a shipped set.
	 *
	 * @param string $name The name.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-an-unknown-name-is-refused
	 */
	#[DataProvider('refusedNames')]
	public function testTheRouteRefusesEverythingElse(string $name): void {
		$this->store->write('css/tokens/utrecht.css', ':root { --nldesign-color-primary: red; }');
		$controller = new RuntimeFileController(
			appName: 'thematiq',
			request: $this->createMock(type: IRequest::class),
			files: $this->locator()
		);

		$this->assertSame(expected: Http::STATUS_NOT_FOUND, actual: $controller->serve($name)->getStatus());
	}//end testTheRouteRefusesEverythingElse()

	/**
	 * A file that is gone by the time it is read (removed between the check and
	 * the read) is a bare 404, not an empty 200.
	 *
	 * @return void
	 */
	public function testTheRouteAnswers404WhenTheFileVanishesBeforeTheRead(): void {
		$store = $this->createMock(type: RuntimeFileStore::class);
		$store->expects($this->once())->method('read')->with('css/custom.css')->willReturn(null);
		$locator = $this->createMock(type: RuntimeFileLocator::class);
		$locator->method('inStore')->with('css/custom.css')->willReturn(true);
		$locator->method('store')->willReturn($store);
		$locator->expects($this->never())->method('contentType');

		$controller = new RuntimeFileController(
			appName: 'thematiq',
			request: $this->createMock(type: IRequest::class),
			files: $locator
		);

		$this->assertSame(expected: Http::STATUS_NOT_FOUND, actual: $controller->serve('css/custom.css')->getStatus());
	}//end testTheRouteAnswers404WhenTheFileVanishesBeforeTheRead()

	/**
	 * The repair step moves an older installs files and keeps shipped ones.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-an-install-from-before-this-change
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-install-and-upgrade-write-nothing
	 */
	public function testTheRepairStepMovesAnOlderInstallsFilesAndKeepsShippedOnes(): void {
		file_put_contents($this->appDir . '/css/custom-overrides.css', ':root { --color-primary: #111111; }');
		file_put_contents($this->appDir . '/css/tokens/custom-oud.css', ':root {}');
		file_put_contents($this->appDir . '/img/logos/utrecht-captured-logo.png', 'PNG');
		$shippedBefore = hash_file('sha256', $this->appDir . '/css/tokens/utrecht.css');

		(new MoveRuntimeFilesToAppData(
			appManager: $this->appManager,
			store: $this->store,
			logger: $this->createMock(type: LoggerInterface::class)
		))->run($this->createMock(type: IOutput::class));

		foreach (['css/custom-overrides.css', 'css/tokens/custom-oud.css', 'img/logos/utrecht-captured-logo.png'] as $name) {
			$this->assertTrue(condition: $this->store->exists($name), message: $name . ' was not moved into the store');
			$this->assertFileDoesNotExist(filename: $this->appDir . '/' . $name, message: $name . ' is still in the app directory');
		}

		$this->assertSame(
			expected: $shippedBefore,
			actual: hash_file('sha256', $this->appDir . '/css/tokens/utrecht.css'),
			message: 'a shipped file was touched'
		);
		$this->assertFileExists(filename: $this->appDir . '/img/logos/utrecht.svg');
	}//end testTheRepairStepMovesAnOlderInstallsFilesAndKeepsShippedOnes()

	/**
	 * The repair step keeps a newer stored copy.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-a-file-that-is-already-in-app-data-is-not-overwritten
	 */
	public function testTheRepairStepKeepsANewerStoredCopy(): void {
		$this->store->write('css/custom-overrides.css', ':root { --color-primary: #222222; }');
		file_put_contents($this->appDir . '/css/custom-overrides.css', ':root { --color-primary: #111111; }');

		(new MoveRuntimeFilesToAppData(
			appManager: $this->appManager,
			store: $this->store,
			logger: $this->createMock(type: LoggerInterface::class)
		))->run($this->createMock(type: IOutput::class));

		$this->assertStringContainsString(needle: '#222222', haystack: (string)$this->store->read('css/custom-overrides.css'));
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/custom-overrides.css');
	}//end testTheRepairStepKeepsANewerStoredCopy()

	/**
	 * Every shipped dark variant is fresh for its source.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-the-generator-changes
	 */
	public function testEveryShippedDarkVariantIsFreshForItsSource(): void {
		// Shipped dark variants are build output now: the release may never
		// rewrite them, so a generator change without regeneration has to fail here.
		$repo = \dirname(__DIR__, 4);
		$reader = new SetFileReader();
		// A set the generator skips may ship a hand-written variant instead
		// (hoog-contrast, thematiq#1023): the generator never touches it, so
		// it cannot go stale. Only an ineligible set may carry one.
		$skipped = (new \ReflectionClassConstant(DarkPaletteService::class, 'SKIPPED_DESIGN_SYSTEMS'))->getValue();
		$manifest = (array)json_decode((string)file_get_contents($repo . '/token-sets.json'), true);
		$designSystems = array_column($manifest, 'design_system', 'id');
		// A set that extends another hashes its ancestors' light files too, root first
		// (DarkPaletteService::sourceHash), so a parent edit makes the child stale.
		$parents = array_column($manifest, 'extends', 'id');
		$stale = [];
		foreach (FileList::glob(pattern: $repo . '/css/tokens/dark/*.css') as $dark) {
			$id = basename($dark, '.css');
			$source = $reader->read($repo, 'css/tokens/' . $id . '.css', null);
			$hash = ($source === null) ? '' : hash('sha256', $source);
			$chain = [$id];
			while (count($chain) <= 4 && is_string($parents[$chain[0]] ?? null) === true
				&& array_key_exists($parents[$chain[0]], $designSystems) === true
				&& in_array($parents[$chain[0]], $chain, true) === false
			) {
				array_unshift($chain, $parents[$chain[0]]);
			}

			if (count($chain) > 1) {
				$data = '';
				foreach ($chain as $member) {
					$data .= $member . "\n" . ($reader->read($repo, 'css/tokens/' . $member . '.css', null) ?? '') . "\n";
				}

				$hash = hash('sha256', $data);
			}

			$header = substr((string)file_get_contents($dark), 0, 512);
			if (str_starts_with($header, '/* HAND-WRITTEN ') === true
				&& in_array(($designSystems[$id] ?? 'nldesign'), $skipped, true) === true
			) {
				continue;
			}

			if ($source === null
				|| str_contains($header, 'DarkPaletteService v' . DarkPaletteService::GENERATOR_VERSION . ' ') === false
				|| str_contains($header, 'sha256:' . $hash) === false
			) {
				$stale[] = $id;
			}
		}

		$this->assertSame(expected: [], actual: $stale, message: 'run php scripts/generate-dark-variants.php and commit the result');
	}//end testEveryShippedDarkVariantIsFreshForItsSource()

	/**
	 * Nothing in lib writes files outside the known places.
	 *
	 * @return void
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-install-and-upgrade-write-nothing
	 * @spec openspec/specs/runtime-file-storage/spec.md#scenario-rendering-a-page-writes-nothing
	 */
	public function testNothingInLibWritesFilesOutsideTheKnownPlaces(): void {
		// Every place allowed to write a file, and why. A new write anywhere
		// else is how runtime files used to end up in the signed app directory.
		$allowed = [
			'Service/RuntimeFile/DirectoryRuntimeFileStore.php' => 'the store tests and the build script use; never wired in the container',
			'Service/RuntimeFile/RuntimeFileLocator.php' => 'a temporary copy from ITempManager, for core APIs that only take a path',
			'Service/FaviconRasteriser.php' => 'the PNG of an SVG favicon, in a temporary file from ITempManager, for core\'s image slot',
			'Repair/MoveRuntimeFilesToAppData.php' => 'removes an older install\'s runtime files from the app directory',
			'Command/ComplianceReport.php' => 'writes the report to the path the admin passes on the command line',
			'Command/ConfigExport.php' => 'writes the export to the path the admin passes on the command line',
			'Service/BrandingPackageReader.php' => 'writes a branding package into the directory the admin names, to keep a house style in Git',
		];
		$lib = \dirname(__DIR__, 4) . '/lib';
		$offenders = [];
		$iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($lib, \FilesystemIterator::SKIP_DOTS));
		foreach ($iterator as $file) {
			if ($file->getExtension() !== 'php') {
				continue;
			}

			$relative = substr($file->getPathname(), (strlen($lib) + 1));
			$code = preg_replace('#/\*.*?\*/|//[^\n]*#s', '', (string)file_get_contents($file->getPathname()));
			if (preg_match('/\b(file_put_contents|rename|unlink|mkdir|copy|touch|rmdir)\s*\(|fopen\s*\([^)]*[\'"][wax]/', (string)$code) === 1
				&& isset($allowed[$relative]) === false
			) {
				$offenders[] = $relative;
			}
		}

		$this->assertSame(
			expected: [],
			actual: $offenders,
			message: 'write runtime files through RuntimeFileStore, or add the file here with a reason'
		);
	}//end testNothingInLibWritesFilesOutsideTheKnownPlaces()
}//end class
