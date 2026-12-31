<?php

/**
 * NL Design Branding Capture Service.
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
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Controller\SettingsController;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Theming\ImageManager;
use OCP\IConfig;

/**
 * Keeps Nextcloud's own branding with a theme.
 *
 * Nextcloud's Theming panel ("Background and color") holds the primary
 * colour, the background colour, whether the background image was removed,
 * and the uploaded background, logo, navigation-bar logo and favicon. None of
 * that lives in a token set, so a theme saved from the editor used to come
 * back without it: applying the theme later re-coloured the components and
 * left the branding of whatever theme happened to be on before.
 *
 * {@see capture()} copies that branding into the theme when it is saved, and
 * the theming sync ({@see ThemingService}) puts it back when the theme is
 * applied. Images are copied as files, because core takes an image only as
 * a file on disk (`ImageManager::updateImage()`), and they are copied rather
 * than referenced because the slot they came from is overwritten by the next
 * theme that brings an image of its own.
 *
 * The captured block is kept in one app value for every set — shipped and
 * custom alike — because a shipped set's metadata is a read-only file in the
 * app, and one store for both keeps "what this theme remembers" in one place.
 * {@see TokenSetService} lays it over the set's own theming.
 *
 * @spec openspec/specs/theming-sync/spec.md#requirement-theming-metadata-in-token-sets
 */
class BrandingCaptureService {

	/**
	 * The app value holding every set's captured branding, by set id.
	 */
	public const CAPTURED_KEY = 'captured_theming';

	/**
	 * The image slots Nextcloud's Theming panel offers.
	 */
	public const IMAGE_KEYS = ['logo', 'logoheader', 'favicon', 'background'];

	/**
	 * The file extension for each image type core accepts.
	 */
	private const EXTENSIONS = [
		'image/svg+xml' => 'svg',
		'image/svg' => 'svg',
		'image/png' => 'png',
		'image/jpeg' => 'jpg',
		'image/jpg' => 'jpg',
		'image/gif' => 'gif',
		'image/webp' => 'webp',
		'image/x-icon' => 'ico',
		'image/vnd.microsoft.icon' => 'ico',
	];

	/**
	 * Core's theming image store.
	 *
	 * @var ImageManager
	 */
	private ImageManager $imageManager;

	/**
	 * The app config: core's theming values, and the captured store.
	 *
	 * @var IConfig
	 */
	private IConfig $config;

	/**
	 * Where captured images are stored: app data, never the app directory.
	 *
	 * Copying them into `img/` inside the app was what put a code integrity
	 * warning in front of every admin who applied their own logo or
	 * background: each copy was a file the release signature does not know.
	 *
	 * @var RuntimeFileStore
	 */
	private RuntimeFileStore $store;

	/**
	 * Constructor.
	 *
	 * @param ImageManager $imageManager Core's theming image store.
	 * @param IConfig $config The app config.
	 * @param RuntimeFileStore $store Where captured images are stored.
	 */
	public function __construct(
		ImageManager $imageManager,
		IConfig $config,
		RuntimeFileStore $store,
	) {
		$this->imageManager = $imageManager;
		$this->config = $config;
		$this->store = $store;
	}//end __construct()

	/**
	 * Copy Nextcloud's current branding into a theme, and remember it.
	 *
	 * The result is the theme's theming block from now on. `captured` marks it
	 * as a snapshot of a whole panel rather than a set's suggestion: applying
	 * it restores exactly this, including a background image that was
	 * removed, or the default one that was never replaced.
	 *
	 * The slots are then recorded as synced to the copied files, because they
	 * ARE those files right now — without it the next apply of this very theme
	 * would offer to "change" every image to itself.
	 *
	 * @param string $setId The token set the branding belongs to.
	 *
	 * @return array<string, mixed> The captured theming block.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#requirement-theming-metadata-in-token-sets
	 */
	public function capture(string $setId): array {
		$this->deleteFiles(setId: $setId);

		$theming = ['captured' => true] + $this->capturedColours() + $this->capturedName() + ['background_mode' => $this->backgroundMode()];
		$theming = $this->withCapturedImages(setId: $setId, theming: $theming);

		$captured = $this->all();
		$captured[$setId] = $theming;
		$this->save(captured: $captured);

		return $theming;
	}//end capture()

	/**
	 * The primary and background colours core theming holds, each when set.
	 *
	 * @return array<string, string> Colour key => value.
	 */
	private function capturedColours(): array {
		$colours = [];
		foreach (['primary_color', 'background_color'] as $colorKey) {
			$value = $this->config->getAppValue('theming', $colorKey, '');
			if ($value !== '') {
				$colours[$colorKey] = $value;
			}
		}

		return $colours;
	}//end capturedColours()

	/**
	 * The name core theming holds, when one is set.
	 *
	 * @return array<string, string> `name` => the name, or nothing.
	 *
	 * @spec openspec/changes/core-theming-name/specs/theming-sync/spec.md#requirement-a-set-may-give-nextcloud-its-name
	 */
	private function capturedName(): array {
		$name = $this->config->getAppValue('theming', 'name', '');
		if ($name === '') {
			return [];
		}

		return ['name' => $name];
	}//end capturedName()

	/**
	 * Which of the three background states core theming is in, before an
	 * image of the admin's own is found: the image removed in favour of the
	 * plain colour, or Nextcloud's default image.
	 *
	 * @return string `color` or `default`.
	 */
	private function backgroundMode(): string {
		if ($this->config->getAppValue('theming', 'backgroundMime', '') === 'backgroundColor') {
			return 'color';
		}

		return 'default';
	}//end backgroundMode()

	/**
	 * Copy each of the admin's images into the theme and record its slot as synced to the copy.
	 *
	 * @param string $setId The token set.
	 * @param array<string, mixed> $theming The theming block so far.
	 *
	 * @return array<string, mixed> The block with the copied images; a copied background makes the mode `image`.
	 */
	private function withCapturedImages(string $setId, array $theming): array {
		foreach (self::IMAGE_KEYS as $imageKey) {
			$path = $this->copyImage(setId: $setId, imageKey: $imageKey);
			if ($path === null) {
				continue;
			}

			$theming[$imageKey] = $path;
			if ($imageKey === 'background') {
				$theming['background_mode'] = 'image';
			}

			$this->config->setAppValue(AppIdentity::APP_ID, SettingsController::SYNCED_IMAGE_PREFIX . $imageKey, $path);
		}

		return $theming;
	}//end withCapturedImages()

	/**
	 * Every set's captured branding, by set id.
	 *
	 * @return array<string, array<string, mixed>> The captured blocks.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#requirement-theming-metadata-in-token-sets
	 */
	public function all(): array {
		$decoded = json_decode((string)$this->config->getAppValue(AppIdentity::APP_ID, self::CAPTURED_KEY, '{}'), true);
		if (is_array($decoded) === false) {
			return [];
		}

		return $decoded;
	}//end all()

	/**
	 * Forget a set's captured branding and remove its copied images.
	 *
	 * @param string $setId The token set.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theming-sync/spec.md#requirement-theming-metadata-in-token-sets
	 */
	public function forget(string $setId): void {
		$this->deleteFiles(setId: $setId);

		$captured = $this->all();
		if (isset($captured[$setId]) === true) {
			unset($captured[$setId]);
			$this->save(captured: $captured);
		}
	}//end forget()

	/**
	 * Copy one of core's images into the app, for a set.
	 *
	 * Named after the set and the slot, with `-captured-` in between, so a
	 * copy can never overwrite a shipped municipality logo or a logo the
	 * theme converter extracted (`img/logos/{id}.{ext}`).
	 *
	 * @param string $setId The token set.
	 * @param string $imageKey The image slot.
	 *
	 * @return string|null The app-relative path written, or null when the slot holds no image of the admin's.
	 */
	private function copyImage(string $setId, string $imageKey): ?string {
		$extension = $this->imageExtension(imageKey: $imageKey);
		if ($extension === null) {
			return null;
		}

		$contents = $this->imageContents(imageKey: $imageKey);
		if ($contents === null) {
			return null;
		}

		$name = $this->directoryFor(imageKey: $imageKey) . '/' . $this->fileName(setId: $setId, imageKey: $imageKey) . '.' . $extension;
		return $this->written(name: $name, contents: $contents);
	}//end copyImage()

	/**
	 * Write a captured image into the app's store.
	 *
	 * @param string $name The app-relative path.
	 * @param string $contents The image bytes.
	 *
	 * @return string|null The path written, or null when the store refuses the write.
	 */
	private function written(string $name, string $contents): ?string {
		try {
			$this->store->write(name: $name, content: $contents);
		} catch (\Throwable $e) {
			return null;
		}

		return $name;
	}//end written()

	/**
	 * The file extension of an image slot the admin filled, by its stored MIME type.
	 *
	 * @param string $imageKey The image slot.
	 *
	 * @return string|null The extension, or null when the slot is empty or of a type not kept.
	 */
	private function imageExtension(string $imageKey): ?string {
		if ($this->imageManager->hasImage($imageKey) === false) {
			return null;
		}

		$mime = $this->config->getAppValue('theming', $imageKey . 'Mime', '');

		return (self::EXTENSIONS[$mime] ?? null);
	}//end imageExtension()

	/**
	 * The bytes of an image slot. An unreadable slot is left out of the theme
	 * rather than failing the save it rides on: the tokens still saved, only
	 * this image will not come back with the theme.
	 *
	 * @param string $imageKey The image slot.
	 *
	 * @return string|null The bytes, or null when the slot cannot be read.
	 */
	private function imageContents(string $imageKey): ?string {
		try {
			return $this->imageManager->getImage($imageKey)->getContent();
		} catch (\Throwable $e) {
			return null;
		}
	}//end imageContents()

	/**
	 * Remove every image copied for a set, whatever its extension.
	 *
	 * @param string $setId The token set.
	 *
	 * @return void
	 */
	private function deleteFiles(string $setId): void {
		foreach (self::IMAGE_KEYS as $imageKey) {
			$base = $this->directoryFor(imageKey: $imageKey) . '/' . $this->fileName(setId: $setId, imageKey: $imageKey);
			foreach (array_unique(array_values(self::EXTENSIONS)) as $extension) {
				$this->store->delete(name: $base . '.' . $extension);
			}
		}
	}//end deleteFiles()

	/**
	 * The directory an image slot is copied into: the two ThemingService
	 * accepts a sync from.
	 *
	 * @param string $imageKey The image slot.
	 *
	 * @return string The app-relative directory.
	 */
	private function directoryFor(string $imageKey): string {
		if ($imageKey === 'background') {
			return 'img/backgrounds';
		}

		return 'img/logos';
	}//end directoryFor()

	/**
	 * The file name (without extension) a set's copy of a slot is kept under.
	 *
	 * @param string $setId The token set.
	 * @param string $imageKey The image slot.
	 *
	 * @return string The file name.
	 */
	private function fileName(string $setId, string $imageKey): string {
		return $setId . '-captured-' . $imageKey;
	}//end fileName()

	/**
	 * Persist every set's captured branding.
	 *
	 * @param array<string, array<string, mixed>> $captured The captured blocks, by set id.
	 *
	 * @return void
	 */
	private function save(array $captured): void {
		$this->config->setAppValue(
			AppIdentity::APP_ID,
			self::CAPTURED_KEY,
			json_encode($captured, JSON_UNESCAPED_SLASHES)
		);
	}//end save()
}//end class
