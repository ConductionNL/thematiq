<?php

/**
 * Unit tests for ThemingService.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://conduction.nl
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FaviconRasteriser;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\ThemingService;
use OCA\Theming\ImageManager;
use OCA\Theming\Service\BackgroundService;
use OCA\Theming\ThemingDefaults;
use OCP\App\IAppManager;
use OCP\ITempManager;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * `ThemingService` is the only thing in this app that WRITES into Nextcloud
 * core theming, and everything it writes is reached through one of four
 * methods: validate colours, validate image paths, apply colours, apply
 * images — plus the reset that undoes all of it.
 *
 * Two of those are security boundaries rather than conveniences.
 * `validateSinglePath()` is what stops a caller pointing core theming at an
 * arbitrary file on disk, and `applyImages()` is the pairing of
 * `ImageManager::updateImage()` with the `{key}Mime` app value that the
 * service's own docblock records as having been missed once — the file was
 * written, `hasImage()` said true, and every page still rendered the stock
 * logo. Both are asserted here on the observable calls, not on a return value
 * alone, because the defect that shipped was a MISSING call with a correct
 * return.
 *
 * The three `OCA\Theming\*` collaborators are first-party Nextcloud classes,
 * present at runtime but not composer dependencies. The PHPUnit legs install a
 * real server, so they resolve there; in a bare source tree they do not, and
 * the suite says so rather than failing on a mock of a class that is absent
 * for an understood reason.
 *
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 */
class ThemingServiceTest extends TestCase {

	/**
	 * The app directory the path validator resolves against.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The image manager mock.
	 *
	 * @var ImageManager&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $imageManager;

	/**
	 * The theming defaults mock — the thing every write lands on.
	 *
	 * @var ThemingDefaults&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $themingDefaults;

	/**
	 * The favicon rasteriser mock; it hands every path back unless a test says otherwise.
	 *
	 * @var FaviconRasteriser&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $favicons;

	/**
	 * The service under test.
	 *
	 * @var ThemingService
	 */
	private ThemingService $service;

	/**
	 * Build the service against a temp app dir holding one real logo file.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-theming-test-' . uniqid();
		mkdir($this->appDir . '/img/logos', 0777, true);
		mkdir($this->appDir . '/img/backgrounds', 0777, true);
		file_put_contents($this->appDir . '/img/logos/present.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');

		$this->imageManager = $this->createMock(type: ImageManager::class);
		$this->themingDefaults = $this->createMock(type: ThemingDefaults::class);
		$this->favicons = $this->createMock(type: FaviconRasteriser::class);
		$this->favicons->method('rasterPath')->willReturnArgument(0);
		$this->service = $this->serviceWith(favicons: $this->favicons);
	}//end setUp()

	/**
	 * Remove the temp app dir after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		if (isset($this->appDir) === true && is_dir($this->appDir) === true) {
			$this->rrmdir(dir: $this->appDir);
		}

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
	 * Three- and six-digit hex are accepted; everything else — including the
	 * named colours and `rgb()` forms CSS would take — is not, because the
	 * value is handed to core theming, which stores a hex string.
	 *
	 * @param string $color The candidate colour.
	 * @param bool $expected Whether it is a valid hex colour.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-invalid-hex-color-rejected
	 * @spec openspec/specs/theming-sync/spec.md#scenario-valid-6-digit-hex-color-accepted
	 * @spec openspec/specs/theming-sync/spec.md#scenario-valid-3-digit-hex-color-accepted
	 */
	#[DataProvider('hexColorProvider')]
	public function testIsValidHexColor(string $color, bool $expected): void {
		$this->assertSame(expected: $expected, actual: $this->service->isValidHexColor(color: $color));
	}//end testIsValidHexColor()

	/**
	 * Colour candidates and their verdicts.
	 *
	 * @return array<string, array{0: string, 1: bool}>
	 */
	public static function hexColorProvider(): array {
		return [
			'six digits' => ['#154273', true],
			'three digits' => ['#abc', true],
			'uppercase' => ['#AABBCC', true],
			'no hash' => ['154273', false],
			'four digits' => ['#1542', false],
			'eight digits with alpha' => ['#15427380', false],
			'named colour' => ['rebeccapurple', false],
			'rgb function' => ['rgb(21, 66, 115)', false],
			'empty' => ['', false],
		];
	}//end hexColorProvider()

	/**
	 * An absent or empty colour parameter is not a validation failure: the
	 * sync sends only what the set actually declares.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-empty-color-field-skipped
	 */
	public function testValidateColorsAcceptsAbsentAndEmptyValues(): void {
		$this->assertNull(actual: $this->service->validateColors(params: []));
		$this->assertNull(actual: $this->service->validateColors(params: ['primary_color' => '']));
		$this->assertNull(
			actual: $this->service->validateColors(params: ['primary_color' => '#154273', 'background_color' => '#ffffff'])
		);
	}//end testValidateColorsAcceptsAbsentAndEmptyValues()

	/**
	 * A malformed colour is named in the message, so the admin panel can say
	 * WHICH field it rejected rather than "invalid input".
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-invalid-color-rejected-with-descriptive-error
	 */
	public function testValidateColorsNamesTheOffendingKey(): void {
		$error = $this->service->validateColors(params: ['background_color' => 'not-a-colour']);

		$this->assertIsString(actual: $error);
		$this->assertStringContainsString(needle: 'background_color', haystack: $error);
		$this->assertStringContainsString(needle: 'not-a-colour', haystack: $error);
	}//end testValidateColorsNamesTheOffendingKey()

	/**
	 * Both colour fields are checked, the hex rule is 3 or 6 digits, and the first error found is returned.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	public function testBothColourFieldsAreValidatedAndTheFirstErrorWins(): void {
		$this->assertSame(
			expected: 'Invalid hex color for background_color: #12',
			actual: $this->service->validateColors(params: ['primary_color' => '#154273', 'background_color' => '#12'])
		);
		$this->assertSame(
			expected: 'Invalid hex color for primary_color: #abcd',
			actual: $this->service->validateColors(params: ['primary_color' => '#abcd', 'background_color' => 'red'])
		);
		$this->assertNull(actual: $this->service->validateColors(params: ['primary_color' => '#abc', 'background_color' => '#AABBCC']));
	}//end testBothColourFieldsAreValidatedAndTheFirstErrorWins()

	/**
	 * Both image fields are checked against the two allowed directories, and the first error found is returned.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	public function testBothImageFieldsAreValidatedAndTheFirstErrorWins(): void {
		file_put_contents($this->appDir . '/img/backgrounds/present.jpg', 'x');

		$this->assertNull(
			actual: $this->service->validateImagePaths(params: ['logo' => 'img/logos/present.svg', 'background' => 'img/backgrounds/present.jpg'])
		);

		$backgroundOutside = $this->service->validateImagePaths(params: ['logo' => 'img/logos/present.svg', 'background' => 'css/tokens/utrecht.css']);
		$this->assertIsString(actual: $backgroundOutside);
		$this->assertStringContainsString(needle: 'Invalid image path for background', haystack: $backgroundOutside);

		$both = $this->service->validateImagePaths(params: ['logo' => 'img/logos/absent.svg', 'background' => 'css/tokens/utrecht.css']);
		$this->assertSame(expected: 'Image file not found: img/logos/absent.svg', actual: $both);
	}//end testBothImageFieldsAreValidatedAndTheFirstErrorWins()

	/**
	 * Path traversal and absolute paths are refused before anything touches
	 * the filesystem. `logo_dark` is validated by the same rules as `logo`
	 * even though it is never passed to core theming.
	 *
	 * @param string $key The image parameter name.
	 * @param string $path The candidate path.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-path-traversal-rejected
	 * @spec openspec/specs/theming-sync/spec.md#scenario-path-traversal-via-dot-dot-prevented
	 * @spec openspec/specs/theming-sync/spec.md#scenario-absolute-path-rejected
	 */
	#[DataProvider('traversalPathProvider')]
	public function testValidateImagePathsRefusesTraversal(string $key, string $path): void {
		$error = $this->service->validateImagePaths(params: [$key => $path]);

		$this->assertIsString(actual: $error);
		$this->assertStringContainsString(needle: 'path traversal not allowed', haystack: $error);
		$this->assertStringContainsString(needle: $key, haystack: $error);
	}//end testValidateImagePathsRefusesTraversal()

	/**
	 * Traversal candidates, one per validated image key.
	 *
	 * @return array<string, array{0: string, 1: string}>
	 */
	public static function traversalPathProvider(): array {
		return [
			'logo climbs out' => ['logo', 'img/logos/../../../../etc/passwd'],
			'background is absolute' => ['background', '/etc/passwd'],
			'dark logo climbs out' => ['logo_dark', '../config/config.php'],
		];
	}//end traversalPathProvider()

	/**
	 * A path that stays inside the app but outside the two permitted
	 * directories is refused on the prefix rule, before the existence check.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-path-outside-allowed-directories-rejected
	 */
	public function testValidateImagePathsRefusesDirectoriesOutsideTheAllowedTwo(): void {
		$error = $this->service->validateImagePaths(params: ['logo' => 'css/tokens/utrecht.css']);

		$this->assertIsString(actual: $error);
		$this->assertStringContainsString(needle: 'img/logos/', haystack: $error);
		$this->assertStringContainsString(needle: 'img/backgrounds/', haystack: $error);
	}//end testValidateImagePathsRefusesDirectoriesOutsideTheAllowedTwo()

	/**
	 * A well-formed path to a file that is not there is refused too — the
	 * prefix rule says where a file may live, not that it does.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-non-existent-image-rejected
	 */
	public function testValidateImagePathsRefusesAMissingFile(): void {
		$error = $this->service->validateImagePaths(params: ['logo' => 'img/logos/absent.svg']);

		$this->assertIsString(actual: $error);
		$this->assertStringContainsString(needle: 'Image file not found', haystack: $error);
	}//end testValidateImagePathsRefusesAMissingFile()

	/**
	 * A path inside `img/logos/` that exists passes, and so does a request
	 * that carries no image at all.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-valid-logo-path-accepted
	 */
	public function testValidateImagePathsAcceptsAnExistingFile(): void {
		$this->assertNull(actual: $this->service->validateImagePaths(params: ['logo' => 'img/logos/present.svg']));
		$this->assertNull(actual: $this->service->validateImagePaths(params: []));
		$this->assertNull(actual: $this->service->validateImagePaths(params: ['logo' => '']));
	}//end testValidateImagePathsAcceptsAnExistingFile()

	/**
	 * `logo_dark` is refused and accepted on the same rules as `logo`, with the same error shapes.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-dark-logo-path-validated-like-the-light-logo
	 *
	 * @return void
	 */
	public function testTheDarkLogoPathFollowsTheSameRulesAndErrorShapesAsTheLogo(): void {
		foreach (['css/tokens/utrecht.css', 'img/logos/absent.svg', '/etc/passwd'] as $path) {
			$light = $this->service->validateImagePaths(params: ['logo' => $path]);
			$dark = $this->service->validateImagePaths(params: ['logo_dark' => $path]);

			$this->assertIsString(actual: $dark, message: $path);
			$expected = str_replace(
				search: ['for logo:', 'Invalid image path for logo '],
				replace: ['for logo_dark:', 'Invalid image path for logo_dark '],
				subject: $light
			);
			$this->assertSame(expected: $expected, actual: $dark, message: $path);
		}

		$this->assertNull(actual: $this->service->validateImagePaths(params: ['logo_dark' => 'img/logos/present.svg']));
		$this->assertNull(actual: $this->service->validateImagePaths(params: ['logo_dark' => '']));
	}//end testTheDarkLogoPathFollowsTheSameRulesAndErrorShapesAsTheLogo()

	/**
	 * Applying a primary colour writes exactly that setting and reports it.
	 * No background colour means no `backgroundMime` write.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-primary-color-applied
	 */
	public function testApplyColorsWritesOnlyWhatWasGiven(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyColors(params: ['primary_color' => '#154273']);

		$this->assertSame(expected: ['primary_color'], actual: $updated);
		$this->assertSame(expected: ['primary_color' => '#154273'], actual: $written);
	}//end testApplyColorsWritesOnlyWhatWasGiven()

	/**
	 * A name is written trimmed; an empty name and one longer than core accepts are not written.
	 *
	 * @spec openspec/changes/core-theming-name/specs/theming-sync/spec.md#requirement-a-set-may-give-nextcloud-its-name
	 *
	 * @return void
	 */
	public function testApplyNameWritesOnlyANameCoreAccepts(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[] = [$setting, $value];
			}
		);

		$this->assertTrue(condition: $this->service->applyName(name: ' Gemeente Zuiddrecht '));
		$this->assertFalse(condition: $this->service->applyName(name: '  '));
		$this->assertFalse(condition: $this->service->applyName(name: str_repeat('a', ThemingService::NAME_MAX_LENGTH + 1)));
		$this->assertSame(expected: [['name', 'Gemeente Zuiddrecht']], actual: $written);
	}//end testApplyNameWritesOnlyANameCoreAccepts()

	/**
	 * Undoing the name is core's own undo of the `name` setting.
	 *
	 * @spec openspec/changes/core-theming-name/specs/theming-sync/spec.md#requirement-a-set-may-give-nextcloud-its-name
	 *
	 * @return void
	 */
	public function testUndoNameUndoesCoresName(): void {
		$this->themingDefaults->expects($this->once())->method('undo')->with('name');

		$this->service->undoName();
	}//end testUndoNameUndoesCoresName()

	/**
	 * A background COLOUR only shows once core stops painting its default
	 * background IMAGE over it, which is the `backgroundMime` app value. So a
	 * background colour with no accompanying image must also write that.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 * @spec openspec/specs/theming-sync/spec.md#scenario-background-color-applied
	 *
	 * @return void
	 */
	public function testApplyColorsRemovesTheDefaultBackgroundImage(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyColors(params: ['background_color' => '#ffffff']);

		$this->assertSame(expected: ['background_color'], actual: $updated);
		$this->assertSame(expected: 'backgroundColor', actual: ($written['backgroundMime'] ?? null));
		$this->assertSame(expected: '#ffffff', actual: ($written['background_color'] ?? null));
	}//end testApplyColorsRemovesTheDefaultBackgroundImage()

	/**
	 * Both colours in one request are both written and both reported.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-update-colors-only
	 * @spec openspec/specs/theming-sync/spec.md#scenario-multiple-colors-applied-simultaneously
	 */
	public function testBothColoursInOneRequestAreWrittenAndReported(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyColors(params: ['primary_color' => '#004699', 'background_color' => '#FFFFFF']);

		$this->assertSame(expected: ['primary_color', 'background_color'], actual: $updated);
		$this->assertSame(expected: '#004699', actual: ($written['primary_color'] ?? null));
		$this->assertSame(expected: '#FFFFFF', actual: ($written['background_color'] ?? null));
	}//end testBothColoursInOneRequestAreWrittenAndReported()

	/**
	 * An empty colour writes nothing and is not reported.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	public function testAnEmptyColourIsNotWrittenOrReported(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyColors(params: ['primary_color' => '', 'background_color' => '#ffffff']);

		$this->assertSame(expected: ['background_color'], actual: $updated);
		$this->assertArrayNotHasKey(key: 'primary_color', array: $written);
	}//end testAnEmptyColourIsNotWrittenOrReported()

	/**
	 * When the same request also carries a background IMAGE, the colour must
	 * not claim the mime slot: `applyImages()` writes the real mime right
	 * after, and writing `backgroundColor` here would be overwritten anyway —
	 * or, on a failed image write, would leave the two disagreeing.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	public function testApplyColorsLeavesTheMimeAloneWhenAnImageIsAlsoGiven(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyColors(
			params: ['background_color' => '#ffffff', 'background' => 'img/backgrounds/whatever.jpg']
		);

		$this->assertSame(expected: ['background_color'], actual: $updated);
		$this->assertArrayNotHasKey(key: 'backgroundMime', array: $written);
	}//end testApplyColorsLeavesTheMimeAloneWhenAnImageIsAlsoGiven()

	/**
	 * A theme that captured Nextcloud's default background image gets that
	 * image back — the background is undone to core's own — instead of the
	 * colour-only background a plain background colour would otherwise force.
	 *
	 * @return void
	 */
	public function testACapturedDefaultBackgroundIsRestoredNotRemoved(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);
		$this->themingDefaults->expects($this->once())->method('undo')->with('background');

		$updated = $this->service->applyColors(
			params: ['background_color' => '#ffffff', 'background_mode' => 'default']
		);

		$this->assertSame(expected: ['background_color', 'background_mode'], actual: $updated);
		$this->assertArrayNotHasKey(key: 'backgroundMime', array: $written);
	}//end testACapturedDefaultBackgroundIsRestoredNotRemoved()

	/**
	 * A theme that captured "Remove background image" gets it back, whether
	 * or not a background colour comes with it.
	 *
	 * @return void
	 */
	public function testACapturedRemovedBackgroundIsRemovedAgain(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyColors(params: ['background_mode' => 'color']);

		$this->assertSame(expected: ['background_mode'], actual: $updated);
		$this->assertSame(expected: 'backgroundColor', actual: ($written['backgroundMime'] ?? null));
	}//end testACapturedRemovedBackgroundIsRemovedAgain()

	/**
	 * An unknown background state is refused before anything is written.
	 *
	 * @return void
	 */
	public function testAnUnknownBackgroundModeIsRefused(): void {
		$this->assertSame(
			expected: 'Invalid background_mode: tiled',
			actual: $this->service->validateImagePaths(params: ['background_mode' => 'tiled'])
		);
		$this->assertNull(actual: $this->service->validateImagePaths(params: ['background_mode' => 'default']));
	}//end testAnUnknownBackgroundModeIsRefused()

	/**
	 * The navigation-bar logo and the favicon are synced like the logo: the
	 * stored file paired with its mime.
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-logo-image-applied
	 */
	public function testApplyImagesSyncsTheNavigationBarLogoAndFavicon(): void {
		$this->imageManager->method('updateImage')->willReturn('image/svg+xml');
		$mimes = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$mimes): void {
				$mimes[$setting] = $value;
			}
		);

		$updated = $this->service->applyImages(
			params: ['logoheader' => 'img/logos/present.svg', 'favicon' => 'img/logos/present.svg']
		);

		$this->assertSame(expected: ['logoheader', 'favicon'], actual: $updated);
		$this->assertSame(expected: ['logoheaderMime' => 'image/svg+xml', 'faviconMime' => 'image/svg+xml'], actual: $mimes);
	}//end testApplyImagesSyncsTheNavigationBarLogoAndFavicon()

	/**
	 * A theme that captured an image of its own never has it removed by the
	 * colour: the image is written by applyImages() right after.
	 *
	 * @return void
	 */
	public function testACapturedImageBackgroundIsNotRemovedByTheColour(): void {
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);
		$this->themingDefaults->expects($this->never())->method('undo');

		$this->service->applyColors(params: ['background_color' => '#ffffff', 'background_mode' => 'image']);

		$this->assertArrayNotHasKey(key: 'backgroundMime', array: $written);
	}//end testACapturedImageBackgroundIsNotRemovedByTheColour()

	/**
	 * The pairing the service exists to keep: `updateImage()` stores the file
	 * and returns the detected mime, and the `{key}Mime` app value is what
	 * `ThemingDefaults::getLogo()` reads to decide a custom image exists at
	 * all. Storing the file without writing the mime is the failure that
	 * reported success while every page kept the stock logo.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-update-logo
	 */
	public function testApplyImagesPairsTheStoredFileWithItsMime(): void {
		$this->imageManager->expects($this->once())
			->method('updateImage')
			->with('logo', $this->appDir . '/img/logos/present.svg')
			->willReturn('image/svg+xml');

		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyImages(params: ['logo' => 'img/logos/present.svg']);

		$this->assertSame(expected: ['logo'], actual: $updated);
		$this->assertSame(expected: ['logoMime' => 'image/svg+xml'], actual: $written);
	}//end testApplyImagesPairsTheStoredFileWithItsMime()

	/**
	 * The background colour does not claim the mime slot when an image comes with it, and
	 * applyImages() then writes the image's own detected mime type for the background slot.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-background-image-applied
	 *
	 * @return void
	 * @spec openspec/specs/platform-properties/spec.md#scenario-a-set-with-a-background-is-synced
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-update-background-image
	 * @spec openspec/specs/theming-sync/spec.md#scenario-background-color-with-a-background-image-in-the-same-request
	 */
	public function testABackgroundImageWritesItsOwnMimeAfterTheColourLeftItAlone(): void {
		file_put_contents($this->appDir . '/img/backgrounds/present.jpg', 'jpeg');
		$this->imageManager->expects($this->once())
			->method('updateImage')
			->with('background', $this->appDir . '/img/backgrounds/present.jpg')
			->willReturn('image/jpeg');

		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$params = ['background_color' => '#FFFFFF', 'background' => 'img/backgrounds/present.jpg'];
		$this->service->applyColors(params: $params);
		$this->assertArrayNotHasKey(key: 'backgroundMime', array: $written);

		$updated = $this->service->applyImages(params: $params);
		$this->assertSame(expected: 'image/jpeg', actual: ($written['backgroundMime'] ?? null));
		$this->assertSame(expected: ['background'], actual: $updated);
	}//end testABackgroundImageWritesItsOwnMimeAfterTheColourLeftItAlone()

	/**
	 * Core refuses an SVG favicon when Imagick cannot read SVG. That slot is left out and the other
	 * slots are still written, so a change of set does not fail on an instance without Imagick.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 *
	 * @return void
	 * @spec openspec/specs/platform-properties/spec.md#scenario-a-favicon-core-cannot-take-is-left-out
	 */
	public function testApplyImagesLeavesOutAnImageCoreRefuses(): void {
		$this->imageManager->method('updateImage')->willReturnCallback(
			function (string $key, string $tmpFile): string {
				if ($key === 'favicon') {
					throw new \Exception('Unsupported image type: image/svg+xml');
				}

				return 'image/svg+xml';
			}
		);

		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[$setting] = $value;
			}
		);

		$updated = $this->service->applyImages(
			params: ['logo' => 'img/logos/present.svg', 'favicon' => 'img/logos/present.svg']
		);

		$this->assertSame(expected: ['logo'], actual: $updated);
		$this->assertSame(expected: ['logoMime' => 'image/svg+xml'], actual: $written);
	}//end testApplyImagesLeavesOutAnImageCoreRefuses()

	/**
	 * The favicon goes to core as the file the rasteriser hands back (the PNG it rendered from an
	 * SVG), and only the favicon goes through it: the logo keeps its SVG.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 *
	 * @return void
	 */
	public function testTheFaviconReachesCoreAsTheRasterisedFile(): void {
		$svg = $this->appDir . '/img/logos/present.svg';
		$png = $this->appDir . '/favicon.png';
		$favicons = $this->createMock(type: FaviconRasteriser::class);
		$favicons->expects($this->once())->method('rasterPath')->with($svg)->willReturn($png);
		$handed = [];
		$this->imageManager->method('updateImage')->willReturnCallback(
			function (string $key, string $tmpFile) use (&$handed): string {
				$handed[$key] = $tmpFile;
				return $key === 'favicon' ? 'image/png' : 'image/svg+xml';
			}
		);

		$updated = $this->serviceWith(favicons: $favicons)->applyImages(
			params: ['logo' => 'img/logos/present.svg', 'favicon' => 'img/logos/present.svg']
		);

		$this->assertSame(expected: ['logo', 'favicon'], actual: $updated);
		$this->assertSame(expected: ['logo' => $svg, 'favicon' => $png], actual: $handed);
	}//end testTheFaviconReachesCoreAsTheRasterisedFile()

	/**
	 * An SVG favicon that cannot be rendered here never reaches core as an SVG: the slot is left
	 * to core and the other images still apply.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 *
	 * @return void
	 */
	public function testAFaviconThatCannotBeRenderedIsLeftToCore(): void {
		$favicons = $this->createMock(type: FaviconRasteriser::class);
		$favicons->method('rasterPath')->willReturn(null);
		$keys = [];
		$this->imageManager->method('updateImage')->willReturnCallback(
			function (string $key, string $tmpFile) use (&$keys): string {
				$keys[] = $key;
				return 'image/svg+xml';
			}
		);

		$updated = $this->serviceWith(favicons: $favicons)->applyImages(
			params: ['logo' => 'img/logos/present.svg', 'favicon' => 'img/logos/present.svg']
		);

		$this->assertSame(expected: ['logo'], actual: $updated);
		$this->assertSame(expected: ['logo'], actual: $keys);
	}//end testAFaviconThatCannotBeRenderedIsLeftToCore()

	/**
	 * The service over the temp app dir: a real locator with an empty store beside it, so
	 * `present.svg` reads as a release file, as a shipped logo does.
	 *
	 * @param FaviconRasteriser $favicons The rasteriser.
	 *
	 * @return ThemingService The service.
	 */
	private function serviceWith(FaviconRasteriser $favicons): ThemingService {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		return new ThemingService(
			imageManager: $this->imageManager,
			themingDefaults: $this->themingDefaults,
			files: new RuntimeFileLocator(
				appManager: $appManager,
				store: new DirectoryRuntimeFileStore(root: $this->appDir . '/.store'),
				urlGenerator: $this->createMock(type: IURLGenerator::class),
				tempManager: $this->createMock(type: ITempManager::class)
			),
			favicons: $favicons
		);
	}//end serviceWith()

	/**
	 * Scenario: Empty image path ignored. An empty or absent image key reaches neither core's image
	 * manager nor the mime settings.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-empty-image-path-ignored
	 *
	 * @return void
	 */
	public function testAnEmptyImagePathTouchesNeitherTheImageManagerNorTheMimeSettings(): void {
		$this->imageManager->expects($this->never())->method('updateImage');
		$this->themingDefaults->expects($this->never())->method('set');

		$this->assertSame(expected: [], actual: $this->service->applyImages(params: ['logo' => '', 'background' => '']));
		$this->assertSame(expected: [], actual: $this->service->applyImages(params: ['logoheader' => null]));
	}//end testAnEmptyImagePathTouchesNeitherTheImageManagerNorTheMimeSettings()

	/**
	 * `logo_dark` is validated like a logo but never applied: core has one
	 * logo slot, and the dark logo is delivered by this app's own generated
	 * dark stylesheet instead.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-dark-logo-is-not-synced-to-nextcloud-core-theming
	 */
	public function testApplyImagesIgnoresTheDarkLogo(): void {
		$this->imageManager->expects($this->never())->method('updateImage');

		$this->assertSame(expected: [], actual: $this->service->applyImages(params: ['logo_dark' => 'img/logos/present.svg']));
		$this->assertSame(expected: [], actual: $this->service->applyImages(params: []));
	}//end testApplyImagesIgnoresTheDarkLogo()

	/**
	 * The sync hands core's ImageManager only the four slots core owns, never
	 * the dark logo (REQ-TPLAT-002, REQ-TPLAT-003).
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-login-background-is-a-core-image-slot-req-tplat-002
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 *
	 * @return void
	 */
	public function testApplyImagesHandsOnlyCoresFourSlotsToTheImageManager(): void {
		$keys = [];
		$this->imageManager->method('updateImage')->willReturnCallback(
			function (string $key, string $tmpFile) use (&$keys): string {
				$keys[] = $key;
				return 'image/svg+xml';
			}
		);
		$image = 'img/logos/present.svg';

		$updated = $this->service->applyImages(
			params: ['logo_dark' => $image, 'logo' => $image, 'logoheader' => $image, 'favicon' => $image, 'background' => $image, 'icon' => $image]
		);

		$this->assertSame(expected: ['logo', 'logoheader', 'favicon', 'background'], actual: $keys);
		$this->assertSame(expected: $keys, actual: $updated);
	}//end testApplyImagesHandsOnlyCoresFourSlotsToTheImageManager()

	/**
	 * Name, slogan and web address stay core's fields: the sync never writes
	 * them, whatever the request carries (REQ-TPLAT-006).
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-name-slogan-and-web-address-are-core-theming-fields-req-tplat-006
	 *
	 * @return void
	 */
	public function testTheSyncNeverWritesNameUrlOrSlogan(): void {
		$this->imageManager->method('updateImage')->willReturn('image/svg+xml');
		$written = [];
		$this->themingDefaults->method('set')->willReturnCallback(
			function (string $setting, string $value) use (&$written): void {
				$written[] = $setting;
			}
		);
		$params = ['primary_color' => '#112233', 'background_color' => '#445566', 'logo' => 'img/logos/present.svg', 'name' => 'Gemeente X', 'url' => 'https://x.example', 'slogan' => 'Samen'];

		$this->service->applyColors(params: $params);
		$this->service->applyImages(params: $params);

		$this->assertNotEmpty($written);
		$this->assertSame(expected: [], actual: array_values(array_intersect($written, ['name', 'url', 'slogan'])));
	}//end testTheSyncNeverWritesNameUrlOrSlogan()

	/**
	 * A reset undoes every setting the sync can write, through the same
	 * `ThemingDefaults::undo()` core's own panel uses — not by writing the
	 * stock set's manifest values, which is what left the previous set's logo
	 * in place after switching back to stock.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/platform-properties/spec.md#scenario-an-administrator-resets-to-stock-nextcloud
	 * @spec openspec/specs/theming-sync/spec.md#scenario-reset-undoes-a-synced-logo
	 */
	public function testResetToDefaultsUndoesEverySyncedSetting(): void {
		$undone = [];
		$this->themingDefaults->method('undo')->willReturnCallback(
			function (string $setting) use (&$undone): string {
				$undone[] = $setting;

				return '';
			}
		);

		$reset = $this->service->resetToDefaults();

		$this->assertSame(expected: ThemingService::RESETTABLE, actual: $reset);
		$this->assertSame(expected: ThemingService::RESETTABLE, actual: $undone);
		$this->assertContains(needle: 'logo', haystack: $undone);
		$this->assertContains(needle: 'background', haystack: $undone);
	}//end testResetToDefaultsUndoesEverySyncedSetting()

	/**
	 * A reset with nothing configured, and a second reset right after the first, both succeed:
	 * every setting is undone each time and nothing throws.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-reset-is-idempotent
	 */
	public function testResetIsIdempotent(): void {
		$calls = 0;
		$this->themingDefaults->method('undo')->willReturnCallback(
			function (string $setting) use (&$calls): string {
				$calls++;

				return '';
			}
		);

		$first = $this->service->resetToDefaults();
		$second = $this->service->resetToDefaults();

		$this->assertSame(expected: $first, actual: $second);
		$this->assertSame(expected: (2 * count(ThemingService::RESETTABLE)), actual: $calls);
	}//end testResetIsIdempotent()

	/**
	 * The colours a reset lands on come from `BackgroundService`'s constants —
	 * core's own fallbacks — not from `getDefaultColorPrimary()`, which
	 * returns the admin-configured primary that a reset is removing.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	public function testGetDefaultColorsReadsCoreFallbacksNotTheConfiguredPrimary(): void {
		$defaults = $this->service->getDefaultColors();

		$this->assertSame(expected: BackgroundService::DEFAULT_COLOR, actual: $defaults['primary_color']);
		$this->assertSame(expected: BackgroundService::DEFAULT_BACKGROUND_COLOR, actual: $defaults['background_color']);
	}//end testGetDefaultColorsReadsCoreFallbacksNotTheConfiguredPrimary()

	/**
	 * The image manager is handed out so callers can ask core what is in each
	 * slot; it must be the same instance the service writes through.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-imagemanager-accessible-via-getter
	 */
	public function testGetImageManagerReturnsTheInjectedInstance(): void {
		$this->assertSame(expected: $this->imageManager, actual: $this->service->getImageManager());
	}//end testGetImageManagerReturnsTheInjectedInstance()

	/**
	 * Giving an image slot back to Nextcloud is core's undo of that slot.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 *
	 * @return void
	 */
	public function testUndoImageUndoesThatSlotInCore(): void {
		$this->themingDefaults->expects($this->once())->method('undo')->with('favicon');
		$this->service->undoImage(key: 'favicon');
	}//end testUndoImageUndoesThatSlotInCore()

	/**
	 * Every refusal of the colour and image checks, with its exact message; empty values are not checked.
	 *
	 * @return void
	 */
	public function testTheExactRefusals(): void {
		$cases = [
			[['primary_color' => '', 'background_color' => 'blue'], 'colors', 'Invalid hex color for background_color: blue'],
			[['primary_color' => '#12'], 'colors', 'Invalid hex color for primary_color: #12'],
			[['primary_color' => '#123456', 'background_color' => ''], 'colors', null],
			[['logo' => '/etc/x.svg'], 'images', 'Invalid image path for logo: path traversal not allowed'],
			[['favicon' => 'img/../x.ico'], 'images', 'Invalid image path for favicon: path traversal not allowed'],
			[['logo_dark' => 'css/x.svg'], 'images', 'Invalid image path for logo_dark: must be in img/logos/ or img/backgrounds/'],
			[['background' => 'img/backgrounds/absent.jpg'], 'images', 'Image file not found: img/backgrounds/absent.jpg'],
			[['logo' => '', 'background_mode' => 'tiled'], 'images', 'Invalid background_mode: tiled'],
			[['logo' => 'x/y.svg', 'background_mode' => 'tiled'], 'images', 'Invalid image path for logo: must be in img/logos/ or img/backgrounds/'],
			[['background_mode' => 'image'], 'images', null],
			[['background_mode' => ''], 'images', null],
		];
		foreach ($cases as [$params, $check, $expected]) {
			$actual = ($check === 'colors') ? $this->service->validateColors(params: $params) : $this->service->validateImagePaths(params: $params);
			$this->assertSame(expected: $expected, actual: $actual, message: json_encode($params));
		}
	}//end testTheExactRefusals()

	/**
	 * Applying a set and resetting to stock write and undo only colours and image slots: the name,
	 * the web address, the slogan and the legal links are core Theming fields thematiq leaves alone.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-name-slogan-and-web-address-are-core-theming-fields-req-tplat-006
	 * @spec openspec/specs/platform-properties/spec.md#scenario-applying-a-set-leaves-the-name-and-web-address-alone
	 */
	public function testApplyingASetAndResettingLeaveNameAndWebAddressAlone(): void {
		$touched = [];
		$record = function (string $setting) use (&$touched): void {
			$touched[] = $setting;
		};
		$this->themingDefaults->method('set')->willReturnCallback($record);
		$this->themingDefaults->method('undo')->willReturnCallback(
			function (string $setting) use (&$touched): string {
				$touched[] = $setting;
				return '';
			}
		);

		$this->service->applyColors(params: ['primary_color' => '#154273', 'background_color' => '#F4F4F4']);
		$this->service->applyImages(params: ['logo' => 'img/logos/present.svg']);
		$this->service->resetToDefaults();

		$coreFields = ['name', 'url', 'slogan', 'imprintUrl', 'privacyUrl'];
		$this->assertNotEmpty(actual: $touched);
		$this->assertSame(expected: [], actual: array_values(array_intersect($coreFields, $touched)));
		$this->assertSame(expected: [], actual: array_values(array_intersect($coreFields, ThemingService::RESETTABLE)));
	}//end testApplyingASetAndResettingLeaveNameAndWebAddressAlone()
}//end class
