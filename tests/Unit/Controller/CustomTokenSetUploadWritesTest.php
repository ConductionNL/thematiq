<?php

/**
 * Unit tests for what an upload actually WRITES, as opposed to what it accepts.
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
use OCA\Thematiq\Tests\Unit\Support\FileList;
use OCP\App\IAppManager;
use OCP\IConfig;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Since the converter landed, the bytes `store()` writes are the CONVERTER'S
 * emitted CSS, not `serialize($accepted)`. The accepted/skipped split is still
 * computed, but it no longer describes the file — and two things follow from
 * that, both of which are asserted here rather than left to reading.
 *
 * FIRST, THE VALUE GATE HAS TO COVER MORE THAN THE ACCEPTED SET. The converter
 * parses `--[\w-]+` and keeps a name it does not recognise verbatim; the
 * validator's name rule is `[a-z0-9-]+`. So `--utrecht-colorPrimary` is
 * emitted by one and rejected by the other, and while the value check sat
 * behind the name check, its value was written to disk unjudged.
 * `stripExternalUrls()` does not cover this: it matches `url(http…)` only,
 * where `isForbiddenValue()` also covers `@import`, `expression(`,
 * `javascript:` and injection characters.
 *
 * SECOND, THE STORED FILE IS NOT THE UPLOADED FILE. A hand-authored
 * `--nldesign-*` document — the one shape the endpoint accepted before this
 * change, and stored verbatim — is now backfilled from the mapping table's
 * fallbacks, so a two-declaration upload is stored as forty. That is a
 * deliberate consequence of routing everything through the converter, and it
 * is the only pre-existing production path through it, so it is pinned here.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 * @spec openspec/specs/custom-token-sets/spec.md
 */
class CustomTokenSetUploadWritesTest extends TestCase {

	/**
	 * The temp app directory the service writes into.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * In-memory appconfig store.
	 *
	 * @var array<string, string>
	 */
	private array $appConfig = [];

	/**
	 * The request mock, reconfigured per test.
	 *
	 * @var IRequest&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $request;

	/**
	 * The controller under test.
	 *
	 * @var CustomTokenSetController
	 */
	private CustomTokenSetController $controller;

	/**
	 * The storage service, exercised for real against the temp dir.
	 *
	 * @var CustomTokenSetService
	 */
	private CustomTokenSetService $service;

	/**
	 * Wire the controller over a temp app dir and a real converter.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-upload-writes-' . uniqid();
		mkdir($this->appDir . '/css/tokens', 0777, true);

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->appConfig[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->appConfig[$key] = (string)$value;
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
		$l->method('t')->willReturnCallback(fn (string $text, $p = []) => match (empty($p)) {
			true => $text, default => vsprintf($text, $p)
		});

		// The converter reads its mapping table and vocabulary stylesheets from
		// the REPO; everything it writes still goes through the service above.
		$repoAppManager = $this->createMock(type: IAppManager::class);
		$repoAppManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));

		$this->request = $this->createMock(type: IRequest::class);
		$this->controller = new CustomTokenSetController(
			appName: 'thematiq',
			request: $this->request,
			pipeline: new CustomSetUploadPipeline(
				service: $this->service,
				validator: new CustomTokenSetValidator(),
				cssParser: new CssParserService(),
				converter: new TokenSetConverterService(
					appManager: $repoAppManager,
					cssParser: new CssParserService(),
					contrast: new ContrastService(),
					dtcgMapper: new DesignTokensMapper(),
					fonts: $this->createMock(type: FontService::class),
					logger: $this->createMock(type: LoggerInterface::class)
				)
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
	 * Remove the temp app dir.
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
	 * Drive one upload of the given CSS.
	 *
	 * @param string $css The uploaded document.
	 * @param string $name The token set display name.
	 * @param string $fileName The file name.
	 *
	 * @return \OCP\AppFramework\Http\JSONResponse The upload response.
	 */
	private function upload(string $css, string $name = 'Gemeente Voorbeeld', string $fileName = 'theme.css') {
		$tmpFile = sys_get_temp_dir() . '/thematiq-upload-' . uniqid();
		file_put_contents($tmpFile, $css);

		$this->request->method('getParam')->willReturnCallback(
			fn (string $key, $default = null) => (match ($key === 'name') {
				true => $name, default => $default
			})
		);
		$this->request->method('getUploadedFile')->willReturn(
			['tmp_name' => $tmpFile, 'name' => $fileName, 'size' => strlen($css)]
		);

		return $this->controller->upload();
	}//end upload()

	/**
	 * What a consumer of the stored file would actually execute: the bytes with
	 * every CSS comment removed.
	 *
	 * Stripped NON-GREEDILY, the way `CustomTokenSetValidator::hasDisallowedSelector()`
	 * does, because that is the weaker of the two readings — a terminator
	 * smuggled into a comment ends the strip early there and leaves whatever
	 * follows as live text.
	 *
	 * @param string $id The stored set id.
	 *
	 * @return string The stored CSS with comments removed.
	 */
	private function liveCssOf(string $id): string {
		return (string)preg_replace(
			'#/\*.*?\*/#s',
			'',
			(string)$this->service->getRawContent(id: $id)
		);
	}//end liveCssOf()

	/**
	 * The CSS files present under the temp app dir.
	 *
	 * @return array<int, string> The file names.
	 */
	private function writtenFiles(): array {
		return array_map('basename', (FileList::glob(pattern: $this->appDir . '/css/tokens/*.css')));
	}//end writtenFiles()

	/**
	 * A forbidden value under a name the validator does NOT accept is refused,
	 * and nothing is written. The converter emits such a name verbatim, so
	 * before the value gate moved ahead of the name split this reached disk
	 * unjudged.
	 *
	 * @param string $name The declaration name the converter keeps verbatim.
	 * @param string $value The forbidden value.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-dangerous-construct-that-survives-normalisation-is-a-hard-422
	 *
	 * @return void
	 */
	#[DataProvider('smuggledValueProvider')]
	public function testAForbiddenValueUnderANameTheValidatorSkipsIsRefused(string $name, string $value): void {
		$css = ":root {\n  --nldesign-color-primary: #154273;\n  " . $name . ': ' . $value . ";\n}\n";

		$response = $this->upload(css: $css);

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertStringContainsString(needle: $name, haystack: $response->getData()['error']);
		$this->assertStringContainsString(needle: 'forbidden value', haystack: $response->getData()['error']);

		// Nothing partial: no manifest entry, no file.
		$this->assertSame(expected: [], actual: $this->service->list());
		$this->assertSame(expected: [], actual: $this->writtenFiles());
	}//end testAForbiddenValueUnderANameTheValidatorSkipsIsRefused()

	/**
	 * Names the converter keeps verbatim but the validator's `[a-z0-9-]+` rule
	 * refuses, each carrying a construct `stripExternalUrls()` does not catch.
	 *
	 * @return array<string, array{0: string, 1: string}>
	 */
	public static function smuggledValueProvider(): array {
		return [
			'camelCase name, expression()' => ['--utrecht-colorPrimary', 'expression(alert(1))'],
			'snake_case name, javascript:' => ['--utrecht-color_secondary', 'javascript:alert(2)'],
			'camelCase name, raw markup' => ['--ams-brandColor', '<script>alert(3)</script>'],
			'snake_case name, javascript: under a third prefix' => ['--denhaag-brand_mark', 'javascript:alert(4)'],
		];
	}//end smuggledValueProvider()

	/**
	 * `@import` inside a VALUE never reaches the value gate, because the
	 * converter's at-rule handling consumes it first and the declaration is
	 * simply not emitted. Pinned separately from the cases above: it is a
	 * second, independent defence, and a test that lumped it in with them
	 * would claim the value gate catches something it never sees.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md
	 *
	 * @return void
	 */
	public function testAnImportInsideAValueIsDroppedBeforeItIsEverStored(): void {
		$response = $this->upload(
			css: ":root {\n  --nldesign-color-primary: #154273;\n  --ams-brandColor: @import url(evil.css);\n}\n"
		);

		$this->assertSame(expected: 200, actual: $response->getStatus());

		$stored = (string)$this->service->getRawContent(id: 'custom-gemeente-voorbeeld');
		$this->assertStringNotContainsString(needle: '@import', haystack: $stored);
		$this->assertStringNotContainsString(needle: 'evil.css', haystack: $stored);
		$this->assertStringNotContainsString(needle: '--ams-brandColor', haystack: $stored);
	}//end testAnImportInsideAValueIsDroppedBeforeItIsEverStored()

	/**
	 * A second declaration smuggled after a semicolon is dropped at parse time:
	 * the served file keeps the token's own value and never names the host.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 */
	public function testASmuggledSecondDeclarationNeverReachesTheServedFile(): void {
		$response = $this->upload(
			css: ":root {\n  --nldesign-color-primary: red; background: url(https://evil.example/x.png);\n}\n"
		);

		$this->assertSame(expected: 200, actual: $response->getStatus());

		$stored = (string)$this->service->getRawContent(id: 'custom-gemeente-voorbeeld');
		$this->assertStringNotContainsString(needle: 'evil.example', haystack: $stored);
		$this->assertDoesNotMatchRegularExpression(pattern: '/(^|[\s;{])background\s*:/', string: $stored);
		// The converter normalises the named colour to hex; the spec still says `red` (see the PR).
		$this->assertSame(expected: '#ff0000', actual: (new CssParserService())->parseRootBlock(css: $stored)['--nldesign-color-primary']);
	}//end testASmuggledSecondDeclarationNeverReachesTheServedFile()

	/**
	 * A comment inside a value is stripped before parsing, so neither the
	 * comment nor what it hides reaches the served file.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-comment-marker-in-a-value-never-reaches-the-served-file
	 */
	public function testACommentMarkerInAValueNeverReachesTheServedFile(): void {
		$response = $this->upload(
			css: ":root {\n  --nldesign-color-primary: #154273 /* hidden-payload */;\n  --nldesign-color-primary-text: #ffffff;\n}\n"
		);

		$this->assertSame(expected: 200, actual: $response->getStatus());

		$stored = (string)$this->service->getRawContent(id: 'custom-gemeente-voorbeeld');
		$this->assertStringNotContainsString(needle: 'hidden-payload', haystack: $stored);
		$this->assertSame(expected: '#154273', actual: (new CssParserService())->parseRootBlock(css: $stored)['--nldesign-color-primary']);
	}//end testACommentMarkerInAValueNeverReachesTheServedFile()

	/**
	 * The same constructs under an ACCEPTED name are refused too — the gate
	 * did not move from one set to the other, it widened to cover both.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-dangerous-construct-that-survives-normalisation-is-a-hard-422
	 *
	 * @return void
	 */
	public function testAForbiddenValueUnderAnAcceptedNameIsStillRefused(): void {
		$response = $this->upload(css: ":root {\n  --nldesign-color-primary: expression(alert(1));\n}\n");

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertSame(expected: [], actual: $this->writtenFiles());
	}//end testAForbiddenValueUnderAnAcceptedNameIsStillRefused()

	/**
	 * A component token whose name IS acceptable and whose value is ordinary
	 * still stores — the gate rejects values, not vocabularies, and the
	 * component layer is the reason those prefixes are accepted at all.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-legitimate-values-with-no-injection-characters-still-succeed
	 *
	 * @return void
	 */
	public function testAWellFormedComponentTokenStillStores(): void {
		$response = $this->upload(
			css: ":root {\n  --nldesign-color-primary: #154273;\n  --utrecht-button-border-radius: 4px;\n}\n"
		);

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['custom-gemeente-voorbeeld.css'], actual: $this->writtenFiles());

		$stored = (string)$this->service->getRawContent(id: 'custom-gemeente-voorbeeld');
		$this->assertStringContainsString(needle: '--utrecht-button-border-radius: 4px;', haystack: $stored);
	}//end testAWellFormedComponentTokenStillStores()

	/**
	 * THE PROVENANCE COMMENT IS A SECOND BYTE-PATH TO DISK. It is built into
	 * the emitted file and never passes the declaration gate, because the
	 * parser only ever collects `--*` names — so a payload that is not a custom
	 * property is dropped before the gate while its bytes are already written.
	 *
	 * A `*​/` in the uploaded FILENAME closed the comment early and turned
	 * everything after it into live CSS, in a file served to anonymous visitors
	 * on the login page.
	 *
	 * @param string $payload The injected provenance value.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md
	 *
	 * @return void
	 */
	#[DataProvider('provenancePayloadProvider')]
	public function testAFilenameCannotCloseTheProvenanceComment(string $payload): void {
		$response = $this->upload(
			css: ":root {\n  --nldesign-color-primary: #154273;\n}\n",
			name: 'Filename Probe',
			fileName: $payload
		);

		$this->assertSame(expected: 200, actual: $response->getStatus());

		// The comment must still be one comment: nothing the filename carried
		// may survive as executable CSS.
		$live = $this->liveCssOf(id: 'custom-filename-probe');
		$this->assertStringNotContainsString(needle: 'attacker.example', haystack: $live);
		$this->assertStringNotContainsString(needle: 'expression(', haystack: $live);
		$this->assertProvenanceValueIsInert(id: 'custom-filename-probe', label: 'source:');
	}//end testAFilenameCannotCloseTheProvenanceComment()

	/**
	 * The same through the version the converter reads out of the uploaded
	 * DOCUMENT. This one does not need a hostile admin — only an admin who
	 * uploads somebody else's theme.
	 *
	 * @param string $payload The injected provenance value.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md
	 *
	 * @return void
	 */
	#[DataProvider('provenancePayloadProvider')]
	public function testADocumentVersionCannotCloseTheProvenanceComment(string $payload): void {
		$document = json_encode(
			[
				'$version' => $payload,
				'color' => ['primary' => ['$type' => 'color', '$value' => '#154273']],
			]
		);

		$response = $this->upload(css: $document, name: 'Version Probe', fileName: 'theme.tokens.json');

		$this->assertSame(expected: 200, actual: $response->getStatus());

		$live = $this->liveCssOf(id: 'custom-version-probe');
		$this->assertStringNotContainsString(needle: 'attacker.example', haystack: $live);
		$this->assertStringNotContainsString(needle: 'expression(', haystack: $live);
		$this->assertProvenanceValueIsInert(id: 'custom-version-probe', label: 'source version:');
	}//end testADocumentVersionCannotCloseTheProvenanceComment()

	/**
	 * Payloads that close the provenance comment and continue with live CSS.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function provenancePayloadProvider(): array {
		return [
			'external image' => ['*/ background-image:url(https://attacker.example/p.png); /*'],
			'expression()' => ['*/ zoom:expression(alert(1)); /*'],
			'a new selector' => ['*/ } a{background:url(https://attacker.example/p.png)} :root{ /*'],
			'a newline and a declaration' => ["*/\n\tbackground-image:url(https://attacker.example/p.png);\n\t/*"],
			// A guard that DELETES the terminator has to survive the terminator
			// being rebuilt out of what it leaves behind: `preg_replace()`
			// consumes non-overlapping matches, so `**//` loses the inner `*/`
			// and the outer `*` and `/` close up into a fresh one. Same for a
			// terminator split by a byte the guard also strips.
			'a doubled terminator' => ['**// background-image:url(https://attacker.example/p.png); /*'],
			'a terminator split by a control byte' => ["*\x00/ background-image:url(https://attacker.example/p.png); /*"],
			'a terminator split by a stripped byte, doubled' => ["*\x00*\x00// zoom:expression(alert(1)); /*"],
		];
	}//end provenancePayloadProvider()

	/**
	 * Assert a provenance value cannot participate in a comment terminator at
	 * all.
	 *
	 * Deliberately stronger than "does not contain `*​/`". That weaker check is
	 * what a previous guard passed while still being bypassable: it deleted the
	 * two-character sequence, and `**​/​/` simply reformed one out of the
	 * characters left adjacent. Asserting that NEITHER character survives has
	 * no such gap — there is no arrangement of the input that can spell a
	 * terminator out of characters that are not there.
	 *
	 * @param string $id The stored set id.
	 * @param string $label The provenance label.
	 *
	 * @return void
	 */
	private function assertProvenanceValueIsInert(string $id, string $label): void {
		$value = $this->provenanceValueOf(id: $id, label: $label);

		$this->assertStringNotContainsString(needle: '*', haystack: $value, message: 'no asterisk may survive into the provenance line');
		$this->assertStringNotContainsString(needle: '/', haystack: $value, message: 'no slash may survive into the provenance line');
		$this->assertMatchesRegularExpression(
			pattern: '/^[\x20-\x7E]*$/',
			string: $value,
			message: 'only printable ASCII may reach the provenance line'
		);
	}//end assertProvenanceValueIsInert()

	/**
	 * The provenance line carrying the given label, as stored.
	 *
	 * @param string $id The stored set id.
	 * @param string $label The provenance label, e.g. `source:`.
	 *
	 * @return string The rest of that line, or '' when absent.
	 */
	private function provenanceValueOf(string $id, string $label): string {
		foreach (explode("\n", (string)$this->service->getRawContent(id: $id)) as $line) {
			if (str_contains($line, $label) === true) {
				return trim(substr($line, (strpos($line, $label) + strlen($label))));
			}
		}

		return '';
	}//end provenanceValueOf()

	/**
	 * A legitimate filename still reaches the provenance block — the guard
	 * strips comment terminators, it does not blank the field.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md
	 *
	 * @return void
	 */
	public function testAnOrdinaryFilenameIsStillRecorded(): void {
		$this->upload(
			css: ":root {\n  --nldesign-color-primary: #154273;\n}\n",
			name: 'Gemeente Voorbeeld',
			fileName: 'gemeente-voorbeeld-tokens.css'
		);

		$this->assertSame(
			expected: 'gemeente-voorbeeld-tokens.css',
			actual: $this->provenanceValueOf(id: 'custom-gemeente-voorbeeld', label: 'source:')
		);
	}//end testAnOrdinaryFilenameIsStillRecorded()

	/**
	 * THE STORED FILE IS NOT THE UPLOADED FILE. A hand-authored `--nldesign-*`
	 * document is the one input shape that worked before the converter, and it
	 * was stored verbatim. It is now backfilled from the mapping table, so the
	 * admin's two declarations are stored as a complete semantic layer.
	 *
	 * The admin's own values are what must survive that: a backfill that
	 * overwrote a declared value would silently re-theme their brand.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-hand-authored-upload-is-backfilled
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-declared-value-is-never-overwritten-by-a-fallback
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-the-backfill-is-inspectable
	 */
	public function testAHandAuthoredUploadIsStoredBackfilledButNeverOverwritten(): void {
		$response = $this->upload(
			css: ":root {\n  --nldesign-color-primary: #7d3f98;\n  --nldesign-color-primary-text: #ffffff;\n}\n"
		);

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'D', actual: $response->getData()['inputKind']);
		// `imported` counts what the ADMIN'S document yielded, not the file.
		$this->assertSame(expected: 2, actual: $response->getData()['imported']);

		$stored = (string)$this->service->getRawContent(id: 'custom-gemeente-voorbeeld');
		$declarations = (new CssParserService())->parseRootBlock(css: $stored);

		// What the admin wrote survives exactly.
		$this->assertSame(expected: '#7d3f98', actual: $declarations['--nldesign-color-primary']);
		$this->assertSame(expected: '#ffffff', actual: $declarations['--nldesign-color-primary-text']);

		// And the file carries far more than was uploaded, filled from the
		// mapping table's fallbacks rather than left to the cascade.
		$this->assertGreaterThan(minimum: 2, actual: count($declarations));
		$this->assertArrayHasKey(key: '--nldesign-color-link', array: $declarations);
		$this->assertArrayHasKey(key: '--nldesign-border-radius', array: $declarations);

		// The report says so per token, so the backfill is inspectable rather
		// than silent: every derived token names why it was derived.
		$derived = array_filter(
			$response->getData()['report'],
			static fn (array $entry): bool => ($entry['action'] ?? '') === 'adapted'
		);
		$this->assertNotEmpty(actual: $derived);
		foreach ($derived as $entry) {
			$this->assertNotSame(expected: '', actual: (string)($entry['reason'] ?? ''), message: (string)$entry['target']);
			$this->assertNotContains(
				needle: $entry['target'],
				haystack: ['--nldesign-color-primary', '--nldesign-color-primary-text'],
				message: 'A declared target is never derived.'
			);
		}

		// The admin's own values are reported as kept, and the counts keep
		// kept and adapted apart.
		$kept = array_column(
			array_filter(
				$response->getData()['report'],
				static fn (array $entry): bool => ($entry['action'] ?? '') === 'kept'
			),
			'target'
		);
		$this->assertSame(expected: ['--nldesign-color-primary', '--nldesign-color-primary-text'], actual: $kept);
		$this->assertSame(expected: 2, actual: $response->getData()['counts']['kept']);
		$this->assertSame(expected: count($derived), actual: $response->getData()['counts']['adapted']);
	}//end testAHandAuthoredUploadIsStoredBackfilledButNeverOverwritten()
	/**
	 * Submit pasted content instead of a file.
	 *
	 * @param string $content The pasted text.
	 * @param string $name The set name.
	 * @param string $sourceName The provenance label.
	 *
	 * @return mixed The response.
	 */
	private function paste(string $content, string $name = 'Gemeente Voorbeeld', string $sourceName = '') {
		$params = ['name' => $name, 'content' => $content, 'sourceName' => $sourceName];
		$this->request->method('getParam')->willReturnCallback(
			fn (string $key, $default = null) => ($params[$key] ?? $default)
		);
		$this->request->method('getUploadedFile')->willReturn(null);

		return $this->controller->upload();
	}//end paste()

	/**
	 * Pasting a theme stores exactly what uploading the same bytes as a file stores.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md#requirement-pasted-content-is-a-first-class-input
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-pasting-the-contents-of-a-theme-file-creates-the-same-set-as-uploading-it
	 *
	 * @return void
	 */
	public function testAPasteStoresWhatTheSameFileStores(): void {
		$theme = '.openwoo-theme { --utrecht-button-primary-action-background-color: #23845c; --utrecht-page-max-inline-size: 1200px; }';

		$this->assertSame(expected: 200, actual: $this->upload(css: $theme, name: 'OpenWOO', fileName: 'design-tokens.css')->getStatus());
		$uploaded = (string)$this->service->getRawContent(id: 'custom-openwoo');

		// A clean instance: same bytes, other way in.
		$this->tearDown();
		$this->appConfig = [];
		$this->setUp();

		$response = $this->paste(content: $theme, name: 'OpenWOO', sourceName: 'design-tokens.css');
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: $uploaded, actual: (string)$this->service->getRawContent(id: 'custom-openwoo'));
		$this->assertSame(expected: 'A', actual: $response->getData()['inputKind']);
		$this->assertArrayHasKey(key: 'layout-fixed-by-nextcloud', array: $response->getData()['reasons']);
	}//end testAPasteStoresWhatTheSameFileStores()

	/**
	 * No file and an empty paste is a 400 that stores nothing.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md#requirement-pasted-content-is-a-first-class-input
	 *
	 * @return void
	 */
	public function testAnEmptyPasteIsRefusedAndStoresNothing(): void {
		$response = $this->paste(content: "  \n ");

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertStringContainsString(needle: 'paste', haystack: $response->getData()['error']);
		$this->assertSame(expected: [], actual: $this->writtenFiles());
	}//end testAnEmptyPasteIsRefusedAndStoresNothing()

	/**
	 * A paste over the validator's size limit is refused like an oversized file.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md#requirement-pasted-content-is-a-first-class-input
	 *
	 * @return void
	 */
	public function testAnOversizedPasteIsRefused(): void {
		$response = $this->paste(content: ':root { --nldesign-color-primary: #154273; }' . str_repeat(' ', CustomTokenSetValidator::MAX_SIZE));

		$this->assertSame(expected: 413, actual: $response->getStatus());
		$this->assertSame(expected: [], actual: $this->writtenFiles());
	}//end testAnOversizedPasteIsRefused()

	/**
	 * A file named tokens.json whose content is CSS is converted as CSS.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md#requirement-theme-sources-are-accepted-not-only-token-sets
	 *
	 * @return void
	 */
	public function testAFileIsReadByItsContentNotItsExtension(): void {
		$response = $this->upload(
			css: '.openwoo-theme { --utrecht-button-primary-action-background-color: #23845c; }',
			name: 'OpenWOO',
			fileName: 'tokens.json'
		);

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'A', actual: $response->getData()['inputKind']);
		$this->assertStringContainsString(needle: '--nldesign-color-primary: #23845c', haystack: $this->liveCssOf(id: 'custom-openwoo'));
	}//end testAFileIsReadByItsContentNotItsExtension()

	/**
	 * Scenario: the OpenProject plugin's set file with a dark block: the dark values are kept and win.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/dark-colours-from-a-file/spec.md#requirement-dark-colours-from-a-file-are-kept
	 */
	public function testDarkValuesFromAFileAreKept(): void {
		$file = (string)file_get_contents(\dirname(__DIR__, 3) . '/tests/fixtures/openproject/cunningham.json');
		$darkPrimary = json_decode($file, true)['dark']['tokens']['primary'];

		$response = $this->upload(css: $file, name: 'Kopie', fileName: 'thematiq-cunningham.json');

		$this->assertSame(expected: 200, actual: $response->getStatus(), message: json_encode($response->getData()));
		$this->assertGreaterThan(minimum: 15, actual: $response->getData()['darkValues']);
		$pins = (string)file_get_contents($this->appDir . '/css/tokens/dark-pins/custom-kopie.css');
		$this->assertStringContainsString(needle: '--nldesign-color-primary: ' . $darkPrimary . ';', haystack: $pins);
		$dark = (string)file_get_contents($this->appDir . '/css/tokens/dark/custom-kopie.css');
		$this->assertStringContainsString(needle: '--nldesign-color-primary: ' . $darkPrimary . ';', haystack: $dark);

		$this->service->delete(id: 'custom-kopie');
		$this->assertFileDoesNotExist(filename: $this->appDir . '/css/tokens/dark-pins/custom-kopie.css');
	}//end testDarkValuesFromAFileAreKept()

	/**
	 * Scenario: a dark value the validator refuses refuses the upload, and nothing is written.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/dark-colours-from-a-file/spec.md#requirement-dark-colours-from-a-file-are-kept
	 */
	public function testAForbiddenDarkValueIsRefused(): void {
		$file = ['id' => 'x', 'name' => 'X', 'tokens' => ['primary' => '#154273'], 'dark' => ['tokens' => ['primary' => 'expression(alert(1))']]];

		$response = $this->upload(css: (string)json_encode($file), name: 'Boos', fileName: 'x.json');

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertStringContainsString(needle: '--nldesign-color-primary', haystack: $response->getData()['error']);
		$this->assertSame(expected: [], actual: $this->writtenFiles());
	}//end testAForbiddenDarkValueIsRefused()

	/**
	 * Content that is neither JSON nor a block of custom properties is refused
	 * with an error that names the four accepted shapes, and the refusal writes
	 * no token set file and adds no manifest entry.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#requirement-accepted-conversion-inputs
	 *
	 * @return void
	 */
	public function testUnrecognisedContentIsRefusedNamingTheFourShapesAndWritesNothing(): void {
		$response = $this->upload(css: "Dear administrator,\nplease make our intranet blue.\n");

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$error = (string)$response->getData()['error'];
		foreach (['built theme CSS', 'W3C Design Tokens JSON', 'Style Dictionary tokens.json', 'existing :root token set'] as $shape) {
			$this->assertStringContainsString(needle: $shape, haystack: $error);
		}

		$this->assertSame(expected: [], actual: $this->service->list());
		$this->assertSame(expected: [], actual: $this->writtenFiles());
	}//end testUnrecognisedContentIsRefusedNamingTheFourShapesAndWritesNothing()
}//end class
