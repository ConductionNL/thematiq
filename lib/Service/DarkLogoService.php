<?php

/**
 * Thematiq service: the administrator's choice of logo for the dark mode, and their own dark logo file.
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
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\IConfig;
use RuntimeException;

/**
 * `dark_logo_mode` says which logo the dark mode shows: the set's dark logo (`set`, the default), the light
 * logo (`same`) or the administrator's own file (`custom`), which is kept in app data folder `dark-logo`.
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
 */
class DarkLogoService {

	/**
	 * The choices, the first is the default.
	 *
	 * @var string[]
	 */
	public const MODES = ['set', 'same', 'custom'];

	/**
	 * The largest file accepted.
	 *
	 * @var int
	 */
	public const MAX_BYTES = (2 * 1024 * 1024);

	/**
	 * App config key of the choice.
	 *
	 * @var string
	 */
	public const KEY_MODE = 'dark_logo_mode';

	/**
	 * App config key of the own file's metadata.
	 *
	 * @var string
	 */
	public const KEY_ASSET = 'dark_logo_asset';

	/**
	 * The app data folder.
	 *
	 * @var string
	 */
	private const FOLDER = 'dark-logo';

	/**
	 * The accepted types and their extension.
	 *
	 * @var array<string, string>
	 */
	private const TYPES = [
		'image/png' => 'png',
		'image/svg+xml' => 'svg',
	];

	/**
	 * Constructor.
	 *
	 * @param IAppData $appData The app's data store.
	 * @param IConfig $config App config.
	 * @param LogoLayerService $logos Finds the set's shipped dark logo.
	 */
	public function __construct(
		private readonly IAppData $appData,
		private readonly IConfig $config,
		private readonly LogoLayerService $logos,
	) {
	}//end __construct()

	/**
	 * The saved choice; an unknown or missing value reads as `set`.
	 *
	 * @return string One of {@see self::MODES}.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public function getMode(): string {
		return self::normaliseMode(mode: (string)$this->config->getAppValue(AppIdentity::APP_ID, self::KEY_MODE, 'set'));
	}//end getMode()

	/**
	 * The file name of a set's own dark logo, `img/logos/<set>-dark.<ext>`.
	 *
	 * @param string $tokenSet The token set id.
	 *
	 * @return string|null The file name, or null when the set ships none.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public function setFile(string $tokenSet): ?string {
		$relative = $this->logos->shippedLogo(name: $tokenSet . '-dark');
		if ($relative === null) {
			return null;
		}

		return basename($relative);
	}//end setFile()

	/**
	 * Save the choice. `custom` needs a stored file.
	 *
	 * @param string $mode One of {@see self::MODES}.
	 *
	 * @return void
	 *
	 * @throws RuntimeException Code 422 for an unknown choice, 409 for `custom` without a file.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public function setMode(string $mode): void {
		if (in_array($mode, self::MODES, true) === false) {
			throw new RuntimeException(message: 'Unknown dark logo choice.', code: 422);
		}

		if ($mode === 'custom' && $this->getAsset() === null) {
			throw new RuntimeException(message: 'No own dark logo uploaded.', code: 409);
		}

		$this->config->setAppValue(AppIdentity::APP_ID, self::KEY_MODE, $mode);
	}//end setMode()

	/**
	 * The own file's metadata.
	 *
	 * @return array{mime: string, size: int, uploadedAt: int, name: string}|null The metadata, or null when there is none.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public function getAsset(): ?array {
		return self::readAssetMeta(raw: (string)$this->config->getAppValue(AppIdentity::APP_ID, self::KEY_ASSET, ''));
	}//end getAsset()

	/**
	 * Validate and keep the own file, replacing the previous one.
	 *
	 * @param string $bytes The file.
	 * @param string $name The file name the administrator picked.
	 *
	 * @return array{mime: string, size: int, uploadedAt: int, name: string} The stored metadata.
	 *
	 * @throws RuntimeException Code 413 when too large, 422 for a refused file.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public function store(string $bytes, string $name): array {
		$mime = $this->acceptedMime(bytes: $bytes);
		$this->assertSafeSvg(mime: $mime, bytes: $bytes);

		$folder = $this->folder();
		$this->removeFiles(folder: $folder);
		$folder->newFile('logo.' . self::TYPES[$mime], $bytes);

		$meta = [
			'mime' => $mime,
			'size' => strlen($bytes),
			'uploadedAt' => time(),
			'name' => self::cleanName(name: $name, extension: self::TYPES[$mime]),
		];
		$this->config->setAppValue(AppIdentity::APP_ID, self::KEY_ASSET, (string)json_encode($meta));

		return $meta;
	}//end store()

	/**
	 * The type of a file that is small enough and an SVG or a PNG.
	 *
	 * @param string $bytes The file.
	 *
	 * @return string The MIME type.
	 *
	 * @throws RuntimeException Code 413 when too large, 422 when not an SVG or PNG.
	 */
	private function acceptedMime(string $bytes): string {
		if (strlen($bytes) > self::MAX_BYTES) {
			throw new RuntimeException(message: 'The file is larger than 2 MB.', code: 413);
		}

		$mime = (new ImageSniffer())->type(bytes: $bytes);
		if ($mime === null || isset(self::TYPES[$mime]) === false) {
			throw new RuntimeException(message: 'Upload an SVG or PNG.', code: 422);
		}

		return $mime;
	}//end acceptedMime()

	/**
	 * Refuse an SVG that holds script or other active content.
	 *
	 * @param string $mime The file's MIME type.
	 * @param string $bytes The file.
	 *
	 * @return void
	 *
	 * @throws RuntimeException Code 422 for an unsafe SVG.
	 */
	private function assertSafeSvg(string $mime, string $bytes): void {
		if ($mime === 'image/svg+xml' && (new ImageSniffer())->isSafeSvg(svg: $bytes) === false) {
			throw new RuntimeException(message: 'The SVG contains script or other active content.', code: 422);
		}
	}//end assertSafeSvg()

	/**
	 * The own file.
	 *
	 * @return array{bytes: string, mime: string}|null The file, or null when there is none.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public function read(): ?array {
		$meta = $this->getAsset();
		if ($meta === null) {
			return null;
		}

		try {
			$file = $this->folder()->getFile('logo.' . self::TYPES[$meta['mime']]);

			return ['bytes' => $file->getContent(), 'mime' => $meta['mime']];
		} catch (NotFoundException $e) {
			return null;
		}
	}//end read()

	/**
	 * A choice as saved, `set` for anything unknown.
	 *
	 * @param string $mode The raw value.
	 *
	 * @return string One of {@see self::MODES}.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public static function normaliseMode(string $mode): string {
		if (in_array($mode, self::MODES, true) === true) {
			return $mode;
		}

		return self::MODES[0];
	}//end normaliseMode()

	/**
	 * The own file's metadata from its config value.
	 *
	 * @param string $raw The JSON value.
	 *
	 * @return array{mime: string, size: int, uploadedAt: int, name: string}|null The metadata, or null.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
	 */
	public static function readAssetMeta(string $raw): ?array {
		$meta = json_decode($raw, true);
		if (is_array($meta) === false || isset(self::TYPES[$meta['mime'] ?? '']) === false) {
			return null;
		}

		return [
			'mime' => (string)$meta['mime'],
			'size' => (int)($meta['size'] ?? 0),
			'uploadedAt' => (int)($meta['uploadedAt'] ?? 0),
			'name' => (string)($meta['name'] ?? ''),
		];
	}//end readAssetMeta()

	/**
	 * A file name fit to show: its base name, at most 120 characters, the stored extension when it has none.
	 *
	 * @param string $name The picked name.
	 * @param string $extension The stored file's extension.
	 *
	 * @return string The name.
	 */
	private static function cleanName(string $name, string $extension): string {
		$base = trim(basename(str_replace('\\', '/', $name)));
		$base = (string)preg_replace('/[\x00-\x1F\x7F]/u', '', $base);
		if ($base === '') {
			return 'logo.' . $extension;
		}

		return mb_substr($base, 0, 120);
	}//end cleanName()

	/**
	 * Remove the stored file, whatever its extension.
	 *
	 * @param ISimpleFolder $folder The folder.
	 *
	 * @return void
	 */
	private function removeFiles(ISimpleFolder $folder): void {
		foreach (self::TYPES as $extension) {
			if ($folder->fileExists('logo.' . $extension) === true) {
				$folder->getFile('logo.' . $extension)->delete();
			}
		}
	}//end removeFiles()

	/**
	 * The app data folder, created on first use.
	 *
	 * @return ISimpleFolder The folder.
	 */
	private function folder(): ISimpleFolder {
		return (new AppDataFolder())->open(appData: $this->appData, name: self::FOLDER);
	}//end folder()
}//end class
