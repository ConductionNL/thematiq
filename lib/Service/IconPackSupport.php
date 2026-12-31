<?php

/**
 * Icon pack name and override handling.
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
 * @spec openspec/specs/icon-packs/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;

/**
 * Normalises icon pack manifest values, reads the admin override and guards
 * path segments. Split from DesignSystemService.
 *
 * @spec openspec/specs/icon-packs/spec.md
 */
final class IconPackSupport {

	/**
	 * The appconfig key holding the (optional) instance-wide icon-pack
	 * override, a directory name under img/icons/, e.g. "dsfr".
	 */
	private const ICON_PACK_CONFIG_KEY = 'icon_pack';

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Reads the appconfig icon-pack override.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The admin-chosen icon pack override, when its pack directory exists.
	 *
	 * @param string $appPath The app directory.
	 *
	 * @return string[] The single override pack, or an empty list.
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	public function override(string $appPath): array {
		$override = trim((string)$this->config->getAppValue(appName: AppIdentity::APP_ID, key: self::ICON_PACK_CONFIG_KEY, default: ''));
		if ($override !== '' && $this->packDirectoryExists(appPath: $appPath, pack: $override) === true) {
			return [$override];
		}

		return [];
	}//end override()

	/**
	 * The design system id of a token set manifest entry, `nldesign` when it omits one.
	 *
	 * @param array<string, mixed> $meta The token set manifest entry.
	 *
	 * @return string The design system id.
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	public function designSystemOf(array $meta): string {
		$designSystemId = ($meta['design_system'] ?? '');
		if (is_string($designSystemId) === true && $designSystemId !== '') {
			return $designSystemId;
		}

		return 'nldesign';
	}//end designSystemOf()

	/**
	 * Normalize an `icon_pack` manifest value to an ordered string list.
	 *
	 * @param mixed $pack The raw `icon_pack` value (string, array, or absent/null).
	 *
	 * @return string[] The normalized ordered pack list.
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	public function normalize(mixed $pack): array {
		if (is_string($pack) === true && $pack !== '') {
			return [$pack];
		}

		if (is_array($pack) === true) {
			return array_values(
				array_filter(
					$pack,
					static fn ($entry): bool => is_string($entry) === true && $entry !== ''
				)
			);
		}

		return [];
	}//end normalize()

	/**
	 * Whether an icon name is safe to interpolate into a filesystem path
	 * (non-empty, no path separators, no `..`).
	 *
	 * @param string $name The candidate icon name.
	 *
	 * @return bool True when safe.
	 *
	 * @spec openspec/specs/icon-packs/spec.md
	 */
	public function isSafeIconName(string $name): bool {
		return $name !== '' && $this->isSafePathSegment(segment: $name);
	}//end isSafeIconName()

	/**
	 * Whether `img/icons/{pack}/` exists on disk, rejecting a `$pack`
	 * containing a path separator or `..` (no traversal outside img/icons/).
	 *
	 * @param string $appPath The app directory.
	 * @param string $pack The candidate pack directory name.
	 *
	 * @return bool True when the pack directory exists.
	 */
	private function packDirectoryExists(string $appPath, string $pack): bool {
		if ($this->isSafePathSegment(segment: $pack) === false) {
			return false;
		}

		return is_dir($appPath . '/img/icons/' . $pack);
	}//end packDirectoryExists()

	/**
	 * Whether a string is safe to use as a single path segment (no `/`, `\`,
	 * or `..`).
	 *
	 * @param string $segment The candidate path segment.
	 *
	 * @return bool True when safe.
	 */
	private function isSafePathSegment(string $segment): bool {
		return $segment !== ''
			&& str_contains($segment, '/') === false
			&& str_contains($segment, '\\') === false
			&& str_contains($segment, '..') === false;
	}//end isSafePathSegment()
}//end class
