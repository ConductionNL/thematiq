<?php

/**
 * Unit tests for BrandingPackageService and BrandingPackageReader.
 *
 * The reader, the font validator and the DTCG converter are the real classes; the
 * package is written to and read from a temporary directory and a real ZIP.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/theme-as-code/spec.md
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\BrandingPackageReader;
use OCA\Thematiq\Service\BrandingPackageService;
use OCA\Thematiq\Service\ConfigBundleService;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\DesignTokensMapper;
use OCA\Thematiq\Service\DtcgValueChecker;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\FontValidator;
use OCA\Thematiq\Service\PackageTokenSourceConverter;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCA\Thematiq\Service\TokenValueValidator;
use OCP\App\IAppManager;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use ZipArchive;

/**
 * Tests for branding packages.
 */
class BrandingPackageServiceTest extends TestCase {

	/**
	 * Temporary working directory.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * The bundle service double.
	 *
	 * @var ConfigBundleService&MockObject
	 */
	private $bundleService;

	/**
	 * The font service double.
	 *
	 * @var FontService&MockObject
	 */
	private $fontService;

	/**
	 * Bundles passed to the bundle import, with their dry-run flag.
	 *
	 * @var array<int, array{0: array<string, mixed>, 1: bool}>
	 */
	private array $imported = [];

	/**
	 * Fonts stored, as [name, role, bytes].
	 *
	 * @var array<int, array{0: string, 1: string, 2: string}>
	 */
	private array $stored = [];

	/**
	 * The font manifest of the running server.
	 *
	 * @var array<string, array<string, mixed>>
	 */
	private array $manifest = [];

	/**
	 * Set up the doubles on a temporary directory.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->dir = sys_get_temp_dir() . '/thematiq-package-' . uniqid();
		mkdir($this->dir, 0777, true);

		$this->manifest = [
			'custom-corporate' => ['name' => 'Corporate', 'role' => 'heading', 'size' => 8],
			'custom-body-text' => ['name' => 'Body Text', 'role' => 'body', 'size' => 8],
		];

		$this->bundleService = $this->createMock(type: ConfigBundleService::class);
		$this->bundleService->method('export')->willReturnCallback(fn (): array => $this->bundle());
		$this->bundleService->method('import')->willReturnCallback(
			function (array $bundle, bool $dryRun = false): array {
				$this->imported[] = [$bundle, $dryRun];

				return ['valid' => true, 'dryRun' => $dryRun, 'applied' => ($dryRun === false), 'sections' => ['config' => []]];
			}
		);

		$this->fontService = $this->createMock(type: FontService::class);
		$this->fontService->method('getManifest')->willReturnCallback(fn (): array => $this->manifest);
		$this->fontService->method('readFontBytes')->willReturnCallback(fn (string $id): string => $this->fontBytes(id: $id));
		$this->fontService->method('slugify')->willReturnCallback(
			fn (string $name): string => trim((string)preg_replace('/[^a-z0-9]+/', '-', strtolower($name)), '-')
		);
		$this->fontService->method('store')->willReturnCallback(
			function (string $displayName, string $role, string $bytes, int $reportedSize): array {
				$this->stored[] = [$displayName, $role, $bytes];

				return ['id' => 'custom-' . $displayName];
			}
		);
	}//end setUp()

	/**
	 * Remove the temporary directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->dir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * A woff2-looking payload.
	 *
	 * @param string $id The font id.
	 *
	 * @return string The bytes.
	 */
	private function fontBytes(string $id): string {
		return 'wOF2' . str_pad($id, 32, '.');
	}//end fontBytes()

	/**
	 * The exported bundle.
	 *
	 * @return array<string, mixed> The bundle.
	 */
	private function bundle(): array {
		return [
			'format' => ConfigBundleService::FORMAT,
			'bundleVersion' => ConfigBundleService::BUNDLE_VERSION,
			'config' => ['tokenSet' => 'custom-gemeente'],
			'customTokenSets' => [
				['id' => 'custom-gemeente', 'name' => 'Gemeente', 'css' => ":root {\n  --nldesign-color-primary: #123456;\n}\n"],
			],
			'customFonts' => ['binariesIncluded' => false, 'manifest' => $this->manifest],
		];
	}//end bundle()

	/**
	 * The service under test, with the real reader, validator and converter.
	 *
	 * @return BrandingPackageService The service.
	 */
	private function service(): BrandingPackageService {
		$repoApp = $this->createMock(type: IAppManager::class);
		$repoApp->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$converter = new TokenSetConverterService(
			appManager: $repoApp,
			cssParser: new CssParserService(),
			contrast: new ContrastService(),
			dtcgMapper: new DesignTokensMapper(),
			fonts: $this->createMock(type: FontService::class),
			logger: $this->createMock(type: LoggerInterface::class)
		);
		$customSets = $this->createMock(type: CustomTokenSetService::class);
		$customSets->method('isCustomId')->willReturnCallback(
			fn (string $id): bool => preg_match('/^custom-[a-z0-9][a-z0-9-]*$/', $id) === 1
		);

		return new BrandingPackageService(
			reader: new BrandingPackageReader(),
			bundleService: $this->bundleService,
			fontService: $this->fontService,
			fontValidator: new FontValidator(),
			tokenSources: new PackageTokenSourceConverter(
				converter: $converter,
				customSets: $customSets,
				values: new DtcgValueChecker(values: new TokenValueValidator())
			)
		);
	}//end service()

	/**
	 * Export writes bundle.json and both fonts; importing the directory and its ZIP
	 * converts the DTCG source and stores both fonts.
	 *
	 * @return void
	 */
	public function testPackageRoundTripsWithTwoFontsAndOneDtcgSource(): void {
		$package = $this->dir . '/branding';
		$written = $this->service()->export(dir: $package);

		$this->assertContains(needle: 'bundle.json', haystack: $written);
		$this->assertFileExists(filename: $package . '/fonts/custom-corporate.woff2');
		$this->assertFileExists(filename: $package . '/fonts/custom-body-text.woff2');
		$exported = json_decode((string)file_get_contents($package . '/bundle.json'), true);
		$this->assertTrue(condition: $exported['customFonts']['binariesIncluded']);

		mkdir($package . '/tokens');
		copy(\dirname(__DIR__) . '/fixtures/dtcg/14-utrecht-real-excerpt.tokens.json', $package . '/tokens/custom-gemeente.json');
		file_put_contents($package . '/REVISION', "3f2a9c1\n");

		$zipPath = $this->dir . '/branding.zip';
		$zip = new ZipArchive();
		$zip->open($zipPath, ZipArchive::CREATE);
		foreach (['bundle.json', 'REVISION', 'fonts/custom-corporate.woff2', 'fonts/custom-body-text.woff2', 'tokens/custom-gemeente.json'] as $file) {
			$zip->addFile($package . '/' . $file, 'branding-main/' . $file);
		}

		$zip->close();

		foreach ([$package, $zipPath] as $source) {
			$this->imported = [];
			$this->stored = [];
			$this->assertTrue(condition: $this->service()->isPackage(path: $source));

			$result = $this->service()->import(path: $source);

			$this->assertTrue(condition: $result['valid'], message: json_encode($result['errors'] ?? []));
			$this->assertSame(expected: '3f2a9c1', actual: $result['revision']);
			$this->assertSame(expected: 2, actual: $result['sections']['customFonts']['count']);
			$this->assertCount(expectedCount: 2, haystack: $this->stored);
			$this->assertSame(expected: ['Corporate', 'heading', $this->fontBytes(id: 'custom-corporate')], actual: $this->stored[0]);

			$applied = end($this->imported);
			$this->assertFalse(condition: $applied[1], message: 'The last bundle import applies.');
			$set = $applied[0]['customTokenSets'][0];
			$this->assertSame(expected: 'custom-gemeente', actual: $set['id']);
			$this->assertSame(expected: 'Gemeente', actual: $set['name']);
			$this->assertStringNotContainsString(needle: '#123456', haystack: $set['css'], message: 'The DTCG source replaced the bundle CSS.');
			$this->assertStringContainsString(needle: '--nldesign-', haystack: $set['css']);
		}
	}//end testPackageRoundTripsWithTwoFontsAndOneDtcgSource()

	/**
	 * A manifest entry without its file is refused whole: no bundle apply, no font stored.
	 *
	 * @return void
	 * @spec openspec/specs/config-portability/spec.md#scenario-a-package-with-a-missing-font-file-is-refused-whole
	 */
	public function testMissingFontFileRefusesThePackageWhole(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		unlink($package . '/fonts/custom-corporate.woff2');

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertStringContainsString(needle: 'fonts/custom-corporate.woff2', haystack: json_encode($result['errors'], JSON_UNESCAPED_SLASHES));
		$this->assertSame(expected: [], actual: $this->stored);
		foreach ($this->imported as $call) {
			$this->assertTrue(condition: $call[1], message: 'Only dry runs may reach the bundle service.');
		}
	}//end testMissingFontFileRefusesThePackageWhole()

	/**
	 * A refused package that could be read still names its revision and hash.
	 *
	 * @return void
	 */
	public function testRefusedPackageNamesItsRevisionAndHash(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		file_put_contents($package . '/REVISION', "9d8c7b6\n");
		unlink($package . '/fonts/custom-corporate.woff2');

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertSame(expected: '9d8c7b6', actual: $result['revision']);
		$this->assertIsString(actual: $result['hash']);
		$this->assertNotSame(expected: '', actual: $result['hash']);

		$unreadable = $this->service()->import(path: $this->dir . '/missing', dryRun: true);
		$this->assertNull(actual: $unreadable['revision']);
		$this->assertNull(actual: $unreadable['hash']);
	}//end testRefusedPackageNamesItsRevisionAndHash()

	/**
	 * A font file that is not woff2 is refused with the validator's message.
	 *
	 * @return void
	 */
	public function testFontFileThatIsNotWoff2IsRefused(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		file_put_contents($package . '/fonts/custom-corporate.woff2', 'not a font');

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertSame(expected: 'customFonts', actual: $result['errors'][0]['section']);
		$this->assertSame(expected: [], actual: $this->stored);
	}//end testFontFileThatIsNotWoff2IsRefused()

	/**
	 * A DTCG source that cannot be converted fails the package.
	 *
	 * @return void
	 */
	public function testUnconvertibleTokenSourceRefusesThePackage(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		mkdir($package . '/tokens');
		file_put_contents($package . '/tokens/custom-gemeente.json', '{"not": "tokens"}');

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertSame(expected: 'tokens', actual: $result['errors'][0]['section']);
		$this->assertSame(expected: [], actual: $this->stored);
	}//end testUnconvertibleTokenSourceRefusesThePackage()

	/**
	 * Issue #941: a DTCG colour that is not a colour refuses the package and
	 * the error names the token, as the editor and the overrides API do.
	 *
	 * @return void
	 */
	public function testInvalidDtcgColourRefusesThePackageNamingTheToken(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		mkdir($package . '/tokens');
		file_put_contents(
			$package . '/tokens/custom-gemeente.json',
			(string)json_encode(
				[
					'nldesign' => [
						'color' => [
							'$type' => 'color',
							'primary' => ['$value' => 'not-a-colour'],
							'primary-text' => ['$value' => '#ffffff'],
						],
					],
				]
			)
		);

		$this->imported = [];
		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$messages = implode("\n", array_map(fn (array $error): string => (string)$error['message'], $result['errors']));
		$this->assertStringContainsString(needle: 'nldesign.color.primary', haystack: $messages);
		$this->assertStringContainsString(needle: 'not-a-colour', haystack: $messages);
		$this->assertStringNotContainsString(needle: 'primary-text', haystack: $messages);
		$this->assertSame(expected: 'tokens', actual: $result['errors'][0]['section']);
		foreach ($this->imported as [$bundle, $dryRun]) {
			$this->assertTrue(condition: $dryRun, message: 'nothing is applied');
		}
	}//end testInvalidDtcgColourRefusesThePackageNamingTheToken()

	/**
	 * Control: valid colours, aliases and the colour object form still apply.
	 *
	 * @return void
	 */
	public function testValidDtcgColoursStillApply(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		mkdir($package . '/tokens');
		file_put_contents(
			$package . '/tokens/custom-gemeente.json',
			(string)json_encode(
				[
					'nldesign' => [
						'color' => [
							'$type' => 'color',
							'primary' => ['$value' => '#8a2be2'],
							'primary-text' => ['$value' => 'white'],
							'primary-hover' => ['$value' => '{nldesign.color.primary}'],
							'primary-light' => ['$value' => ['colorSpace' => 'srgb', 'components' => [1, 0.9, 1]]],
						],
					],
				]
			)
		);

		$result = $this->service()->import(path: $package);

		$this->assertTrue(condition: $result['valid'], message: json_encode($result['errors'] ?? []));
	}//end testValidDtcgColoursStillApply()

	/**
	 * A dry run validates fonts and writes nothing.
	 *
	 * @return void
	 */
	public function testDryRunStoresNothing(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);

		$result = $this->service()->import(path: $package, dryRun: true);

		$this->assertTrue(condition: $result['valid']);
		$this->assertFalse(condition: $result['applied']);
		$this->assertSame(expected: [], actual: $this->stored);
		$this->assertCount(expectedCount: 1, haystack: $this->imported);
		$this->assertTrue(condition: $this->imported[0][1]);
	}//end testDryRunStoresNothing()

	/**
	 * A bare bundle file is not a package, so the import keeps its old font behaviour.
	 *
	 * @return void
	 * @spec openspec/specs/config-portability/spec.md#scenario-a-bare-bundle-keeps-its-old-font-behaviour
	 */
	public function testBareBundleFileIsNotAPackage(): void {
		$file = $this->dir . '/bundle.json';
		file_put_contents($file, json_encode($this->bundle()));

		$this->assertFalse(condition: $this->service()->isPackage(path: $file));
		$this->assertFalse(condition: $this->service()->isPackage(path: $this->dir . '/missing'));
	}//end testBareBundleFileIsNotAPackage()

	/**
	 * The hash ignores file order and changes with any content.
	 *
	 * @return void
	 */
	public function testHashChangesWithContentOnly(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		$reader = new BrandingPackageReader();

		$first = $reader->hash(path: $package);
		$this->assertSame(expected: $first, actual: $reader->hash(path: $package));

		file_put_contents($package . '/REVISION', 'abc');
		$this->assertNotSame(expected: $first, actual: $reader->hash(path: $package));
	}//end testHashChangesWithContentOnly()
	/**
	 * Rewrite the exported package's bundle.json through a callback.
	 *
	 * @param string $package The package directory.
	 * @param callable $change Takes and returns the decoded bundle.
	 *
	 * @return void
	 */
	private function rewriteBundle(string $package, callable $change): void {
		$bundle = json_decode((string)file_get_contents($package . '/bundle.json'), true);
		file_put_contents($package . '/bundle.json', json_encode($change($bundle)));
	}//end rewriteBundle()

	/**
	 * A package that cannot be read is invalid, with the reader's message under `package`.
	 *
	 * @return void
	 */
	public function testUnreadablePackageIsInvalid(): void {
		$result = $this->service()->import(path: $this->dir . '/missing', dryRun: true);

		$this->assertFalse(condition: $result['valid']);
		$this->assertTrue(condition: $result['dryRun']);
		$this->assertSame(expected: 'package', actual: $result['errors'][0]['section']);
		$this->assertStringContainsString(needle: 'does not exist', haystack: $result['errors'][0]['message']);
		$this->assertSame(expected: [], actual: $this->imported);
	}//end testUnreadablePackageIsInvalid()

	/**
	 * The bundle service's own dry-run errors refuse the package and nothing is applied.
	 *
	 * @return void
	 */
	public function testBundleValidationErrorsRefuseThePackage(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);

		$this->bundleService = $this->createMock(type: ConfigBundleService::class);
		$this->bundleService->expects($this->once())->method('import')
			->with($this->callback('is_array'), true)
			->willReturn(['valid' => false, 'errors' => [['section' => 'config', 'message' => 'Bad config.']]]);

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertContains(needle: ['section' => 'config', 'message' => 'Bad config.'], haystack: $result['errors']);
		$this->assertSame(expected: [], actual: $this->stored);
	}//end testBundleValidationErrorsRefuseThePackage()

	/**
	 * A font manifest that is not a list stores no fonts but still applies the bundle.
	 *
	 * @return void
	 */
	public function testNonArrayFontManifestStoresNoFonts(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		$this->rewriteBundle(package: $package, change: function (array $bundle): array {
			$bundle['customFonts']['manifest'] = 'none';
			return $bundle;
		});

		$result = $this->service()->import(path: $package);

		$this->assertTrue(condition: $result['valid'], message: json_encode($result['errors'] ?? []));
		$this->assertSame(expected: [], actual: $this->stored);
	}//end testNonArrayFontManifestStoresNoFonts()

	/**
	 * A package that would take the server over the font limit is refused.
	 *
	 * @return void
	 */
	public function testPackageOverTheFontLimitIsRefused(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		for ($i = 0; $i < FontValidator::MAX_FONTS; $i++) {
			$this->manifest['custom-other-' . $i] = ['name' => 'Other ' . $i, 'role' => 'body', 'size' => 8];
		}

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertSame(
			expected: ['section' => 'customFonts', 'message' => 'The package would take the server over ' . FontValidator::MAX_FONTS . ' fonts.'],
			actual: end($result['errors'])
		);
		$this->assertSame(expected: [], actual: $this->stored);
	}//end testPackageOverTheFontLimitIsRefused()

	/**
	 * A manifest entry that is not an object has no name, so the font is refused.
	 *
	 * @return void
	 */
	public function testNonArrayFontEntryIsRefusedForItsName(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		$this->rewriteBundle(package: $package, change: function (array $bundle): array {
			$bundle['customFonts']['manifest']['custom-corporate'] = 'Corporate';
			return $bundle;
		});

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertSame(expected: 'custom-corporate', actual: $result['errors'][0]['id']);
		$this->assertSame(expected: 'fonts/custom-corporate.woff2: A font display name is required.', actual: $result['errors'][0]['message']);
	}//end testNonArrayFontEntryIsRefusedForItsName()

	/**
	 * A font whose id does not match its name is refused.
	 *
	 * @return void
	 */
	public function testFontIdNotMatchingItsNameIsRefused(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		$this->rewriteBundle(package: $package, change: function (array $bundle): array {
			$bundle['customFonts']['manifest']['custom-corporate']['name'] = 'Something Else';
			return $bundle;
		});

		$result = $this->service()->import(path: $package);

		$this->assertFalse(condition: $result['valid']);
		$this->assertSame(
			expected: ['section' => 'customFonts', 'id' => 'custom-corporate', 'message' => 'The font id custom-corporate does not match its name "Something Else".'],
			actual: $result['errors'][0]
		);
		$this->assertSame(expected: [], actual: $this->stored);
	}//end testFontIdNotMatchingItsNameIsRefused()

	/**
	 * A font already on the server under the same id is deleted before the package's copy is stored.
	 *
	 * @return void
	 */
	public function testExistingFontIsReplaced(): void {
		$package = $this->dir . '/branding';
		$this->service()->export(dir: $package);
		$this->fontService->method('getEntry')->willReturnCallback(
			fn (string $id): ?array => ($id === 'custom-corporate' ? ['name' => 'Corporate'] : null)
		);
		$this->fontService->expects($this->once())->method('delete')->with('custom-corporate');

		$result = $this->service()->import(path: $package);

		$this->assertTrue(condition: $result['valid'], message: json_encode($result['errors'] ?? []));
		$this->assertCount(expectedCount: 2, haystack: $this->stored);
	}//end testExistingFontIsReplaced()
}//end class
