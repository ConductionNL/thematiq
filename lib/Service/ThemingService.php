<?php

/**
 * NL Design Theming Service.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Theming\ImageManager;
use OCA\Theming\Service\BackgroundService;
use OCA\Theming\ThemingDefaults;

/**
 * Service for managing Nextcloud theming values.
 *
 * Handles validation and application of color and image changes
 * to the Nextcloud theming system.
 *
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 */
class ThemingService {

	/**
	 * The theming image manager.
	 *
	 * @var ImageManager
	 */
	private ImageManager $imageManager;

	/**
	 * The theming defaults service.
	 *
	 * @var ThemingDefaults
	 */
	private ThemingDefaults $themingDefaults;

	/**
	 * Finds a set's images, shipped in the release or stored at runtime.
	 *
	 * @var RuntimeFileLocator
	 */
	private RuntimeFileLocator $files;

	/**
	 * Renders an SVG favicon to the PNG core serves as the touch icon.
	 *
	 * @var FaviconRasteriser
	 */
	private FaviconRasteriser $favicons;

	/**
	 * Constructor.
	 *
	 * @param ImageManager $imageManager The theming image manager.
	 * @param ThemingDefaults $themingDefaults The theming defaults service.
	 * @param RuntimeFileLocator $files Finds a set's images, shipped or stored at runtime.
	 * @param FaviconRasteriser $favicons Renders an SVG favicon to a PNG.
	 */
	public function __construct(
		ImageManager $imageManager,
		ThemingDefaults $themingDefaults,
		RuntimeFileLocator $files,
		FaviconRasteriser $favicons,
	) {
		$this->imageManager = $imageManager;
		$this->themingDefaults = $themingDefaults;
		$this->files = $files;
		$this->favicons = $favicons;
	}//end __construct()

	/**
	 * Validate a hex color string.
	 *
	 * @param string $color The color to validate.
	 *
	 * @return bool True if valid hex color.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function isValidHexColor(string $color): bool {
		return (bool)preg_match('/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $color);
	}//end isValidHexColor()

	/**
	 * Validate color parameters from the request.
	 *
	 * @param array $params The request parameters.
	 *
	 * @return string|null An error message if validation fails, or null on success.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function validateColors(array $params): ?string {
		foreach (['primary_color', 'background_color'] as $colorKey) {
			if ($this->hasValue(params: $params, key: $colorKey) === true && $this->isValidHexColor(color: $params[$colorKey]) === false) {
				return "Invalid hex color for $colorKey: {$params[$colorKey]}";
			}
		}

		return null;
	}//end validateColors()

	/**
	 * Whether a request parameter is given and not empty.
	 *
	 * @param array<string, mixed> $params The request parameters.
	 * @param string $key The parameter.
	 *
	 * @return bool True when it holds a value.
	 */
	private function hasValue(array $params, string $key): bool {
		return isset($params[$key]) === true && $params[$key] !== '';
	}//end hasValue()

	/**
	 * Validate image path parameters from the request.
	 *
	 * @param array $params The request parameters.
	 *
	 * @return string|null An error message if validation fails, or null on success.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function validateImagePaths(array $params): ?string {
		// `logo_dark` follows the exact same traversal/prefix/existence rules
		// as `logo` (see the theming-sync spec's dark-logo requirement), even
		// though it is deliberately never passed to applyImages()/core
		// theming — Nextcloud core has a single logo slot
		// (nextcloud/server#47357); the dark logo is delivered by nldesign's
		// own generated dark stylesheet instead.
		foreach (['logo', 'logoheader', 'favicon', 'background', 'logo_dark'] as $imageKey) {
			$error = $this->imagePathError(params: $params, imageKey: $imageKey);
			if ($error !== null) {
				return $error;
			}
		}

		return $this->backgroundModeError(params: $params);
	}//end validateImagePaths()

	/**
	 * What is wrong with one image parameter, when it is given.
	 *
	 * @param array<string, mixed> $params The request parameters.
	 * @param string $imageKey The image slot.
	 *
	 * @return string|null The error, or null when it is absent, empty or fine.
	 */
	private function imagePathError(array $params, string $imageKey): ?string {
		if ($this->hasValue(params: $params, key: $imageKey) === false) {
			return null;
		}

		return $this->validateSinglePath(
			imageKey: $imageKey,
			imagePath: $params[$imageKey]
		);
	}//end imagePathError()

	/**
	 * What is wrong with the background mode, when one is given.
	 *
	 * @param array<string, mixed> $params The request parameters.
	 *
	 * @return string|null The error, or null.
	 */
	private function backgroundModeError(array $params): ?string {
		$mode = ($params['background_mode'] ?? '');
		if ($mode !== '' && in_array($mode, ['image', 'color', 'default'], true) === false) {
			return "Invalid background_mode: $mode";
		}

		return null;
	}//end backgroundModeError()

	/**
	 * Validate a single image path for security and existence.
	 *
	 * @param string $imageKey The image key name.
	 * @param string $imagePath The image path to validate.
	 *
	 * @return string|null An error message if validation fails, or null on success.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	private function validateSinglePath(string $imageKey, string $imagePath): ?string {
		$problem = $this->pathShapeProblem(imagePath: $imagePath);
		if ($problem !== null) {
			return "Invalid image path for $imageKey: $problem";
		}

		if ($this->files->exists(name: $imagePath) === false) {
			return "Image file not found: $imagePath";
		}

		return null;
	}//end validateSinglePath()

	/**
	 * What is wrong with the shape of an image path: a traversal, or a place outside the image directories.
	 *
	 * @param string $imagePath The app-relative path.
	 *
	 * @return string|null The problem, or null.
	 */
	private function pathShapeProblem(string $imagePath): ?string {
		if ($this->isTraversal(imagePath: $imagePath) === true) {
			return 'path traversal not allowed';
		}

		if ($this->inImageDirectory(imagePath: $imagePath) === false) {
			return 'must be in img/logos/ or img/backgrounds/';
		}

		return null;
	}//end pathShapeProblem()

	/**
	 * Whether an image path climbs out of its directory or is absolute.
	 *
	 * @param string $imagePath The app-relative path.
	 *
	 * @return bool True for a traversal.
	 */
	private function isTraversal(string $imagePath): bool {
		return str_contains($imagePath, '..') || str_starts_with($imagePath, '/');
	}//end isTraversal()

	/**
	 * Whether an image path is in one of the image directories.
	 *
	 * @param string $imagePath The app-relative path.
	 *
	 * @return bool True for a path in img/logos/ or img/backgrounds/.
	 */
	private function inImageDirectory(string $imagePath): bool {
		return str_starts_with($imagePath, 'img/logos/') || str_starts_with($imagePath, 'img/backgrounds/');
	}//end inImageDirectory()

	/**
	 * Apply color changes to the theming defaults.
	 *
	 * @param array $params The request parameters.
	 *
	 * @return array The list of updated color keys.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function applyColors(array $params): array {
		$updated = [];

		foreach (['primary_color', 'background_color'] as $colorKey) {
			if (isset($params[$colorKey]) === true && $params[$colorKey] !== '') {
				$this->themingDefaults->set(setting: $colorKey, value: $params[$colorKey]);
				$updated[] = $colorKey;
			}
		}

		return $this->applyBackgroundMode(params: $params, updated: $updated);
	}//end applyColors()

	/**
	 * Put the background in the state the theme asks for, after its colours.
	 *
	 * @param array $params The request parameters.
	 * @param array $updated The colour keys applyColors() already wrote.
	 *
	 * @return array The updated keys, plus `background_mode` when a mode was applied.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	private function applyBackgroundMode(array $params, array $updated): array {
		// A theme that CAPTURED Nextcloud's branding says which of the three
		// background states it was saved in, and gets exactly that back:
		// "Remove background image" (`color`), Nextcloud's own default image
		// (`default`), or an image of its own (`image`, which applyImages()
		// writes right after).
		$mode = ($params['background_mode'] ?? '');
		if ($this->applyCapturedMode(mode: $mode) === true) {
			$updated[] = 'background_mode';

			return $updated;
		}

		// Without a mode — every set that did not capture a panel — a plain
		// background colour only shows when there is no background IMAGE:
		// core paints its default image blob over the colour until the admin
		// presses "Remove background image", which is exactly this app value.
		// Set it here unless the same request also brings a background image,
		// which applyImages() writes (and whose mime then overrides this)
		// right after.
		if ($mode === '' && in_array('background_color', $updated, true) === true && $this->hasValue(params: $params, key: 'background') === false) {
			$this->themingDefaults->set(setting: 'backgroundMime', value: 'backgroundColor');
		}

		return $updated;
	}//end applyColors()

	/**
	 * Restore a captured background state: the image removed in favour of the colour, or Nextcloud's default image.
	 *
	 * @param string $mode The captured background mode, '' when none.
	 *
	 * @return bool True when the mode was `color` or `default` and was applied.
	 */
	private function applyCapturedMode(string $mode): bool {
		if ($mode === 'color') {
			$this->themingDefaults->set(setting: 'backgroundMime', value: 'backgroundColor');

			return true;
		}

		if ($mode === 'default') {
			$this->themingDefaults->undo(setting: 'background');

			return true;
		}

		return false;
	}//end applyCapturedMode()

	/**
	 * Apply image changes to the theming image manager.
	 *
	 * `ImageManager::updateImage()` only stores the FILE and hands back the
	 * mime type it detected; the `{key}Mime` app value is the caller's job, and
	 * it is what `ThemingDefaults::getLogo()` reads to decide whether a custom
	 * image exists at all. Dropping the return value therefore looked like a
	 * successful sync — `applyImages()` reported `["logo"]`, the file was
	 * written, `ImageManager::hasImage()` said true — while every page kept
	 * rendering the stock Nextcloud logo. Core's own
	 * `ThemingController::uploadImage()` pairs the two calls the same way.
	 *
	 * @param array $params The request parameters.
	 *
	 * @return array The list of updated image keys.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 * @spec openspec/specs/theming-sync/spec.md
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-login-background-is-a-core-image-slot-req-tplat-002
	 * An image core refuses (an SVG favicon on an instance whose Imagick cannot read SVG) is left
	 * out: its slot keeps its image and it is not reported as updated, so the set still applies.
	 * An SVG favicon reaches core as a 512 px PNG, because core serves the favicon as the touch icon
	 * the web app manifest promises as a PNG; when it cannot be rendered the slot is left to core.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 */
	public function applyImages(array $params): array {
		$updated = [];

		foreach (['logo', 'logoheader', 'favicon', 'background'] as $imageKey) {
			if ($this->applyOneImage(params: $params, imageKey: $imageKey) === true) {
				$updated[] = $imageKey;
			}
		}

		return $updated;
	}//end applyImages()

	/**
	 * Hand one requested image slot to core.
	 *
	 * @param array  $params   The request parameters.
	 * @param string $imageKey The image slot.
	 *
	 * @return bool True when the slot was updated.
	 */
	private function applyOneImage(array $params, string $imageKey): bool {
		if (isset($params[$imageKey]) === false || $params[$imageKey] === '') {
			return false;
		}

		$fullPath = $this->corePath(imageKey: $imageKey, name: (string)$params[$imageKey]);
		if ($fullPath === null) {
			return false;
		}

		return $this->storeImage(imageKey: $imageKey, tmpFile: $fullPath);
	}//end applyOneImage()

	/**
	 * The path core reads an image from. A shipped image has one; a captured or uploaded one lives
	 * in app data and is handed over as a temporary copy. An SVG favicon is rendered to a PNG.
	 *
	 * @param string $imageKey The image slot.
	 * @param string $name     The image name.
	 *
	 * @return string|null The path, or null when there is none.
	 */
	private function corePath(string $imageKey, string $name): string|null {
		$fullPath = $this->files->localPath(name: $name);
		if ($fullPath !== null && $imageKey === 'favicon') {
			$fullPath = $this->favicons->rasterPath(path: $fullPath);
		}

		return $fullPath;
	}//end corePath()

	/**
	 * Give core an image. Core refuses one it cannot take (an SVG favicon when Imagick has no SVG
	 * support): that slot keeps what it has, and the other slots and the set go on.
	 *
	 * @param string $imageKey The image slot.
	 * @param string $tmpFile  The image file.
	 *
	 * @return bool True when core took the image.
	 */
	private function storeImage(string $imageKey, string $tmpFile): bool {
		try {
			$mime = $this->imageManager->updateImage(key: $imageKey, tmpFile: $tmpFile);
		} catch (\Exception $e) {
			return false;
		}

		$this->themingDefaults->set(setting: $imageKey . 'Mime', value: $mime);

		return true;
	}//end storeImage()

	/**
	 * The settings a reset to stock Nextcloud undoes, in the order core's own
	 * panel would: colours first, then the image slots. The navigation-bar
	 * logo and the favicon are among them because a theme can now bring them.
	 *
	 * @var string[]
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-login-background-is-a-core-image-slot-req-tplat-002
	 */
	public const RESETTABLE = ['primary_color', 'background_color', 'logo', 'logoheader', 'favicon', 'background'];

	/**
	 * Give one image slot back to Nextcloud: core's undo deletes the stored image and its mime, so the
	 * page falls back to core's own.
	 *
	 * @param string $key The image slot (logo, logoheader, favicon, background).
	 *
	 * @return void
	 *
	 * @spec openspec/specs/platform-properties/spec.md#requirement-the-favicon-is-a-core-image-slot-the-theming-sync-may-fill-req-tplat-003
	 */
	public function undoImage(string $key): void {
		$this->themingDefaults->undo(setting: $key);
	}//end undoImage()

	/**
	 * Undo everything Thematiq may have synced into Nextcloud theming.
	 *
	 * Selecting the stock `nextcloud` set means "Nextcloud's own colours and
	 * logo" — not "match the values in a manifest entry", which is what the
	 * sync did before and why switching back to stock kept the previous set's
	 * logo. Core's `ThemingDefaults::undo()` is the same call its panel's undo
	 * arrows make: it deletes the app value, and for an image slot deletes the
	 * stored image and its `{key}Mime`, so `getLogo()` falls back to core's own.
	 *
	 * @return array<int, string> The settings that were reset (always the full list; undo is idempotent).
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function resetToDefaults(): array {
		foreach (self::RESETTABLE as $setting) {
			$this->themingDefaults->undo(setting: $setting);
		}

		return self::RESETTABLE;
	}//end resetToDefaults()

	/**
	 * The colours core falls back to when nothing is configured, so a reset
	 * dialog can show what "default" will look like before it is applied.
	 *
	 * Read from `BackgroundService`'s constants, not from
	 * `ThemingDefaults::getDefaultColorPrimary()`: that method returns the
	 * ADMIN-configured primary (the default for users), which is exactly the
	 * value a reset removes.
	 *
	 * @return array{primary_color: string, background_color: string} The stock colours.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @psalm-suppress UndefinedClass OCA\Theming is a first-party Nextcloud app,
	 *                 present at runtime but not a composer dependency, so it is
	 *                 absent during analysis — the same rationale this file
	 *                 already carries for ThemingDefaults.
	 */
	public function getDefaultColors(): array {
		return [
			'primary_color' => BackgroundService::DEFAULT_COLOR,
			'background_color' => BackgroundService::DEFAULT_BACKGROUND_COLOR,
		];
	}//end getDefaultColors()

	/**
	 * Get the current Nextcloud theming image manager.
	 *
	 * @return ImageManager The image manager instance.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 */
	public function getImageManager(): ImageManager {
		return $this->imageManager;
	}//end getImageManager()
}//end class
