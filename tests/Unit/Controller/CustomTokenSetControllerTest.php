<?php

/**
 * Unit tests for CustomTokenSetController.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\CustomTokenSetController;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomSetRecords;
use OCA\Thematiq\Service\CustomSetSources;
use OCA\Thematiq\Service\CustomSetUploadPipeline;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\DesignTokensMapper;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCP\App\IAppManager;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IConfig;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Unit tests for the custom token set upload controller's DTCG response
 * shape: structured `errors`/`importWarnings`/`version`, additive to the
 * pre-existing `imported`/`skipped`/`warnings` (contrast) shape, and the
 * zero-yield 422 with full diagnostics.
 *
 * Uses a real {@see CustomTokenSetService} against a temp app directory
 * (mirroring {@see \OCA\Thematiq\Tests\Unit\Service\CustomTokenSetServiceTest})
 * so the response is exercised end-to-end through storage, not mocked away.
 */
class CustomTokenSetControllerTest extends TestCase {

	/**
	 * The temp app directory standing in for the nldesign app path.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * What the IL10N mock puts before every translation, to tell a translated message from a raw one.
	 *
	 * @var string
	 */
	private string $translated = '';

	/**
	 * In-memory appconfig store: key => value.
	 *
	 * @var array<string, string>
	 */
	private array $appConfig = [];

	/**
	 * The controller under test.
	 *
	 * @var CustomTokenSetController
	 */
	private CustomTokenSetController $controller;

	/**
	 * The request mock, reconfigured per test via {@see self::mockRequest()}.
	 *
	 * @var IRequest&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $request;

	/**
	 * The service under exercise (real instance, temp-dir backed).
	 *
	 * @var CustomTokenSetService
	 */
	private CustomTokenSetService $service;

	/**
	 * Set up a temp app dir + mocked config/request before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/nldesign-controller-test-' . uniqid();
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

		$l = $this->createMock(type: IL10N::class);
		$l->method('t')->willReturnCallback(
			function (string $text, $parameters = []) {
				if (empty($parameters) === true) {
					return $this->translated . $text;
				}

				return $this->translated . vsprintf($text, $parameters);
			}
		);

		// The converter reads the mapping table and the two vocabulary
		// stylesheets out of the app directory, which for it must be the REPO,
		// not the temp dir the service writes into — hence a second app-manager
		// mock. Everything the converter writes still goes through $this->service
		// and lands in the temp dir.
		$repoAppManager = $this->createMock(type: IAppManager::class);
		$repoAppManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));

		$converter = new TokenSetConverterService(
			appManager: $repoAppManager,
			cssParser: new CssParserService(),
			contrast: new ContrastService(),
			dtcgMapper: new DesignTokensMapper(),
			fonts: $this->createMock(type: FontService::class),
			logger: $this->createMock(type: LoggerInterface::class)
		);

		$this->request = $this->createMock(type: IRequest::class);
		$this->controller = new CustomTokenSetController(
			appName: 'nldesign',
			request: $this->request,
			pipeline: new CustomSetUploadPipeline(
				service: $this->service,
				validator: new CustomTokenSetValidator(),
				cssParser: new CssParserService(),
				converter: $converter
			),
			records: new CustomSetRecords(
				l: $l,
				auditService: $this->createMock(type: ThemingAuditService::class),
				config: $config,
				themingService: $this->createMock(type: ThemingService::class)
			),
			sources: new CustomSetSources(
				designSystems: $this->createMock(type: DesignSystemService::class)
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
	 * Configure the request mock for one upload call: `name` param and an
	 * uploaded file with the given filename/content.
	 *
	 * @param string $name The token-set display name param.
	 * @param string $filename The uploaded filename (drives extension routing).
	 * @param string $content The raw uploaded file content.
	 *
	 * @return void
	 */
	private function mockUpload(string $name, string $filename, string $content): void {
		$tmpFile = (sys_get_temp_dir() . '/nldesign-upload-' . uniqid());
		file_put_contents($tmpFile, $content);

		$this->request->method('getParam')->willReturnCallback(
			fn (string $key, $default = null) => (match ($key === 'name') {
				true => $name, default => $default
			})
		);
		$this->request->method('getUploadedFile')->willReturn(
			[
				'tmp_name' => $tmpFile,
				'name' => $filename,
				'size' => strlen($content),
			]
		);
	}//end mockUpload()

	/**
	 * A well-formed DTCG upload returns the additive `errors`/`importWarnings`/
	 * `version` fields alongside the pre-existing `imported`/`skipped`/`warnings`.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-declared-package-version-is-recorded-and-listed
	 */
	public function testUploadDtcgReturnsStructuredDiagnosticsAndVersion(): void {
		$document = [
			'$version' => '2.3.1',
			'color' => [
				'primary' => [
					'$type' => 'color',
					'$value' => '#154273',
					'$deprecated' => 'Use color.brand.primary instead',
				],
			],
			'shadow' => ['elevation-1' => ['$type' => 'shadow', '$value' => '0 1px 2px']],
		];

		$this->mockUpload(name: 'Gemeente Voorbeeld', filename: 'theme.tokens.json', content: json_encode($document));

		$response = $this->controller->upload();
		$this->assertInstanceOf(expected: JSONResponse::class, actual: $response);

		$data = $response->getData();
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'custom-gemeente-voorbeeld', actual: $data['id']);
		$this->assertSame(expected: 1, actual: $data['imported']);
		$this->assertSame(expected: '2.3.1', actual: $data['version']);
		$this->assertCount(expectedCount: 1, haystack: $data['importWarnings']);
		$this->assertSame(expected: 'color.primary', actual: $data['importWarnings'][0]['path']);

		$skippedPaths = array_column($data['skipped'], 'path');
		$this->assertContains(needle: 'shadow.elevation-1', haystack: $skippedPaths);

		// Version + import warnings round-trip through the manifest/list.
		$listed = $this->service->list();
		$this->assertSame(expected: '2.3.1', actual: $listed[0]['version']);
		$this->assertNotEmpty(actual: $listed[0]['importWarnings']);
	}//end testUploadDtcgReturnsStructuredDiagnosticsAndVersion()

	/**
	 * A CSS file with two accepted tokens is stored under the slug of its display name and listed.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-admin-uploads-a-valid-css-token-set
	 *
	 * @return void
	 */
	public function testAValidCssUploadIsStoredUnderTheSlugOfItsNameAndListed(): void {
		$css = ":root { --nldesign-color-primary: #007bc7; --nldesign-color-primary-text: #ffffff; }";
		$this->mockUpload(name: 'Gemeente Voorbeeld', filename: 'huisstijl.css', content: $css);

		$response = $this->controller->upload();

		$data = $response->getData();
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'custom-gemeente-voorbeeld', actual: $data['id']);
		$this->assertSame(expected: 2, actual: $data['imported']);
		$this->assertSame(expected: [], actual: $data['skipped']);
		$this->assertFileExists(filename: $this->appDir . '/css/tokens/custom-gemeente-voorbeeld.css');
		$this->assertSame(expected: [], actual: glob($this->appDir . '/css/tokens/*.tmp*') ?: []);
		$this->assertSame(expected: ['Gemeente Voorbeeld'], actual: array_column($this->service->list(), 'name'));
	}//end testAValidCssUploadIsStoredUnderTheSlugOfItsNameAndListed()

	/**
	 * A zero-yield DTCG document (well-formed, but nothing maps) is rejected
	 * with HTTP 422 carrying the full structured diagnostics.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-zero-yield-import-fails-actionably
	 */
	public function testUploadZeroYieldDtcgReturns422WithDiagnostics(): void {
		$document = [
			'shadow' => ['elevation-1' => ['$type' => 'shadow', '$value' => '0 1px 2px']],
			'spacing' => ['unit' => ['$type' => 'dimension', '$value' => ['value' => 4, 'unit' => 'px']]],
		];

		$this->mockUpload(name: 'Empty Set', filename: 'empty.tokens.json', content: json_encode($document));

		$response = $this->controller->upload();
		$this->assertSame(expected: 422, actual: $response->getStatus());

		$data = $response->getData();
		$this->assertArrayHasKey(key: 'error', array: $data);
		$this->assertSame(expected: 0, actual: $data['imported']);
		$this->assertCount(expectedCount: 2, haystack: $data['skipped']);
		$this->assertSame(expected: [], actual: $data['errors']);

		// Nothing was persisted.
		$this->assertSame(expected: [], actual: $this->service->list());
	}//end testUploadZeroYieldDtcgReturns422WithDiagnostics()

	/**
	 * A malformed JSON upload is rejected with HTTP 422 and no file is written.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-malformed-json-is-rejected
	 */
	public function testUploadMalformedJsonReturns422(): void {
		$this->mockUpload(name: 'Broken', filename: 'broken.tokens.json', content: '{ "color": { "primary": {');

		$response = $this->controller->upload();
		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertArrayHasKey(key: 'error', array: $response->getData());
		$this->assertSame(expected: [], actual: $this->service->list());
		$this->assertSame(expected: [], actual: $this->storedFiles());
	}//end testUploadMalformedJsonReturns422()

	/**
	 * An alias-cycle diagnostic surfaces in the response `errors` with the
	 * full cycle path, while the valid sibling token still imports.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-alias-cycle-produces-an-actionable-per-token-error
	 */
	public function testUploadWithAliasCycleStillImportsValidTokenAndReportsError(): void {
		$document = [
			'a' => ['x' => ['$type' => 'color', '$value' => '{b.y}']],
			'b' => ['y' => ['$type' => 'color', '$value' => '{a.x}']],
			'color' => ['primary' => ['$type' => 'color', '$value' => '#154273']],
		];

		$this->mockUpload(name: 'Cycle Set', filename: 'cycle.tokens.json', content: json_encode($document));

		$response = $this->controller->upload();
		$this->assertSame(expected: 200, actual: $response->getStatus());

		$data = $response->getData();
		$errorPaths = array_column($data['errors'], 'reason', 'path');
		$this->assertSame(expected: 'alias-cycle', actual: ($errorPaths['a.x'] ?? null));
		$this->assertSame(expected: 1, actual: $data['imported']);
		$details = array_column($data['errors'], 'detail', 'path');
		$this->assertSame(expected: 'a.x -> b.y -> a.x', actual: ($details['a.x'] ?? null));
	}//end testUploadWithAliasCycleStillImportsValidTokenAndReportsError()

	/**
	 * A second upload whose name slugs to a taken id is refused with 409 and a
	 * message in the admin's language, and the stored set stays as it was.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-slug-collisions-are-rejected
	 */
	public function testUploadOfATakenNameIsRefusedWith409InTheAdminsLanguage(): void {
		$css = ":root {\n  --nldesign-color-primary: #007bc7;\n}\n";
		$this->mockUpload(name: 'Gemeente Voorbeeld', filename: 'theme.css', content: $css);
		$this->assertSame(expected: 200, actual: $this->controller->upload()->getStatus());
		$before = [$this->service->list(), $this->storedFiles()];

		$this->translated = 'NL:';
		$response = $this->controller->upload();

		$this->assertSame(expected: 409, actual: $response->getStatus());
		$this->assertSame(
			expected: 'NL:A custom token set named "Gemeente Voorbeeld" already exists. Delete or rename it first.',
			actual: $response->getData()['error']
		);
		$this->assertSame(expected: $before, actual: [$this->service->list(), $this->storedFiles()]);
	}//end testUploadOfATakenNameIsRefusedWith409InTheAdminsLanguage()

	/**
	 * Every file under the temp app directory with its contents.
	 *
	 * @return array<string, string> Path => contents.
	 */
	private function storedFiles(): array {
		$files = [];
		$iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($this->appDir, \FilesystemIterator::SKIP_DOTS));
		foreach ($iterator as $file) {
			$files[$file->getPathname()] = (string) file_get_contents($file->getPathname());
		}

		ksort($files);
		return $files;
	}//end storedFiles()

	/**
	 * A CSS upload's response is unaffected by the DTCG additive fields —
	 * no `errors`/`importWarnings`/`version` keys are present.
	 *
	 * @return void
	 */
	public function testUploadCssResponseOmitsDtcgFields(): void {
		$this->mockUpload(
			name: 'Css Set',
			filename: 'theme.css',
			content: ":root {\n  --nldesign-color-primary: #007bc7;\n}\n"
		);

		$response = $this->controller->upload();
		$this->assertSame(expected: 200, actual: $response->getStatus());

		$data = $response->getData();
		$this->assertArrayNotHasKey(key: 'errors', array: $data);
		$this->assertArrayNotHasKey(key: 'importWarnings', array: $data);
		$this->assertArrayNotHasKey(key: 'version', array: $data);
	}//end testUploadCssResponseOmitsDtcgFields()

	/**
	 * A semicolon-smuggled value mapped from a DTCG JSON token is rejected by
	 * the same isForbiddenValue() gate the CSS path uses — the injection is
	 * not limited to the CSS upload format.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-the-w3c-design-tokens-path-is-gated-identically
	 */
	public function testJsonUploadWithSemicolonSmugglingIsRejected(): void {
		$document = [
			'color' => [
				'primary' => [
					'$type' => 'color',
					'$value' => 'red; --nldesign-evil: url(javascript:alert(1))',
				],
			],
		];

		$this->mockUpload(name: 'Gemeente Voorbeeld', filename: 'theme.tokens.json', content: json_encode($document));

		$response = $this->controller->upload();

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertArrayHasKey(key: 'error', array: $response->getData());
	}//end testJsonUploadWithSemicolonSmugglingIsRejected()

	/**
	 * A comment-marker-smuggled value mapped from a DTCG JSON token is
	 * rejected the same way.
	 *
	 * @return void
	 */
	public function testJsonUploadWithCommentMarkerSmugglingIsRejected(): void {
		$document = [
			'color' => [
				'primary' => [
					'$type' => 'color',
					'$value' => 'red */ .evil { color: red',
				],
			],
		];

		$this->mockUpload(name: 'Gemeente Voorbeeld', filename: 'theme.tokens.json', content: json_encode($document));

		$response = $this->controller->upload();

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertArrayHasKey(key: 'error', array: $response->getData());
	}//end testJsonUploadWithCommentMarkerSmugglingIsRejected()

	/**
	 * Scenario: A dangerous construct that survives normalisation is a hard 422.
	 * A CSS upload carrying `expression(`, `javascript:` or a raw `<` is refused
	 * with HTTP 422 naming the property, and neither a CSS file nor a manifest
	 * entry is written.
	 *
	 * @param string $property       The declared property.
	 * @param string $value          The dangerous value.
	 * @param bool   $namesProperty  Whether the refusal names the declared property: an accepted name is
	 *                               refused at a property derived from it, so only a kept name is named.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-dangerous-construct-that-survives-normalisation-is-a-hard-422
	 */
	#[\PHPUnit\Framework\Attributes\DataProvider('dangerousCssDeclarations')]
	public function testACssUploadWithADangerousValueIsRefusedAndNothingIsWritten(string $property, string $value, bool $namesProperty): void {
		$this->mockUpload(name: 'Gemeente Voorbeeld', filename: 'huisstijl.css', content: ':root { ' . $property . ': ' . $value . '; }');

		$response = $this->controller->upload();

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertStringContainsString(needle: 'forbidden value', haystack: json_encode($response->getData()));
		if ($namesProperty === true) {
			$this->assertStringContainsString(needle: $property, haystack: json_encode($response->getData()));
		}

		$written = glob($this->appDir . '/css/tokens/custom-*');
		$this->assertSame(expected: [], actual: $written);
		$this->assertSame(expected: [], actual: $this->service->list());
	}//end testACssUploadWithADangerousValueIsRefusedAndNothingIsWritten()

	/**
	 * Dangerous declarations: under a name the converter keeps verbatim and
	 * under an accepted name.
	 *
	 * @return array<string, array{string, string, bool}> The declarations.
	 */
	public static function dangerousCssDeclarations(): array {
		return [
			'expression() under a kept name' => ['--utrecht-colorPrimary', 'expression(alert(1))', true],
			'javascript: under a kept name' => ['--utrecht-colorPrimary', 'url(javascript:alert(1))', true],
			'raw markup under a kept name' => ['--utrecht-colorPrimary', '<script>', true],
			'expression() under an accepted name' => ['--nldesign-color-primary', 'expression(alert(1))', false],
			'javascript: under an accepted name' => ['--nldesign-color-primary', 'url(javascript:alert(1))', false],
			'raw markup under an accepted name' => ['--nldesign-color-primary', '<script>', false],
		];
	}//end dangerousCssDeclarations()

	/**
	 * A legitimate mapped value (no injection characters) is accepted and
	 * stored — no regression for benign W3C Design Tokens uploads.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-the-w3c-design-tokens-path-is-gated-identically
	 */
	public function testJsonUploadWithCleanValueIsAccepted(): void {
		$document = [
			'color' => [
				'primary' => [
					'$type' => 'color',
					'$value' => '#154273',
				],
			],
		];

		$this->mockUpload(name: 'Gemeente Voorbeeld', filename: 'theme.tokens.json', content: json_encode($document));

		$response = $this->controller->upload();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'custom-gemeente-voorbeeld', actual: $response->getData()['id']);
		$this->assertSame(expected: 1, actual: $response->getData()['imported']);
	}//end testJsonUploadWithCleanValueIsAccepted()
}//end class
