<?php

/**
 * What REUSE.toml says about a file of this repository.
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
 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Reads the licence annotations of `REUSE.toml`, for the shell catalogue.
 *
 * It tells a licence an annotation gives a file by name (`override`) from the
 * repository default, because only the first is a statement about that file.
 *
 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
 */
class ReuseLicences {

	/**
	 * A file's content, or the empty string when it is not there.
	 *
	 * @param string $path The absolute path.
	 *
	 * @return string The content.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
	 */
	public function read(string $path): string {
		if (is_file($path) === false) {
			return '';
		}

		return (string)file_get_contents($path);
	}//end read()

	/**
	 * Whether a file of the repository still holds a statement written down about it.
	 *
	 * @param string $appPath The app root path.
	 * @param array<string, string> $statement The repository-relative file (`source`) and the words it says (`quote`).
	 *
	 * @return bool True while the file holds the quote.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
	 */
	public function stillSays(string $appPath, array $statement): bool {
		return str_contains($this->read(path: $appPath . '/' . $statement['source']), $statement['quote']);
	}//end stillSays()

	/**
	 * The licence `REUSE.toml` gives a file.
	 *
	 * An `override` annotation that names the file wins. Without one the
	 * repository default applies, which says no more than "nobody claimed
	 * this file".
	 *
	 * @param string $file The repository-relative path.
	 * @param array<int, array{paths: string[], licence: string, override: bool}> $annotations The annotations.
	 *
	 * @return array{licence: string|null, stated: bool} The SPDX identifier, and whether an override names the file.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
	 */
	public function licenceOf(string $file, array $annotations): array {
		$default = null;
		foreach ($annotations as $annotation) {
			foreach ($annotation['paths'] as $path) {
				if (self::matches(path: $path, file: $file) === false) {
					continue;
				}

				if ($annotation['override'] === true) {
					return ['licence' => $annotation['licence'], 'stated' => true];
				}

				$default = $annotation['licence'];
			}
		}

		return ['licence' => $default, 'stated' => false];
	}//end licenceOf()

	/**
	 * Whether a REUSE path pattern (`*` within a directory, `**` across) names the file.
	 *
	 * @param string $path The annotation's path pattern.
	 * @param string $file The repository-relative path.
	 *
	 * @return bool True when the pattern matches the whole path.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
	 */
	private static function matches(string $path, string $file): bool {
		$pattern = '#^' . str_replace(['\*\*', '\*'], ['.*', '[^/]*'], preg_quote($path, '#')) . '$#';
		return preg_match($pattern, $file) === 1;
	}//end matches()

	/**
	 * The annotations of `REUSE.toml`: their paths, licence and precedence.
	 *
	 * Read with patterns, not a TOML parser: the file is ours, and its
	 * annotations all have the three keys read here.
	 *
	 * @param string $appPath The app root path.
	 *
	 * @return array<int, array{paths: string[], licence: string, override: bool}> The annotations, in file order.
	 *
	 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-logo-is-redistributable-only-when-the-repository-says-so
	 */
	public function annotations(string $appPath): array {
		$toml = (string)preg_replace('/^\s*#.*$/m', '', $this->read(path: $appPath . '/REUSE.toml'));

		$annotations = [];
		foreach (array_slice(explode('[[annotations]]', $toml), 1) as $block) {
			$annotation = self::annotation(block: $block);
			if ($annotation !== null) {
				$annotations[] = $annotation;
			}
		}

		return $annotations;
	}//end reuseAnnotations()

	/**
	 * One `[[annotations]]` block: its paths, licence and whether it overrides; null without a licence or paths.
	 *
	 * @param string $block The block's text.
	 *
	 * @return array{paths: list<string>, licence: string, override: bool}|null The annotation.
	 */
	private static function annotation(string $block): ?array {
		if (preg_match('/^SPDX-License-Identifier\s*=\s*"([^"]+)"/m', $block, $licence) !== 1
			|| preg_match('/^path\s*=\s*(\[[^\]]*\]|"[^"]*")/m', $block, $paths) !== 1
		) {
			return null;
		}

		preg_match_all('/"([^"]+)"/', $paths[1], $names);

		return [
			'paths' => $names[1],
			'licence' => $licence[1],
			'override' => (preg_match('/^precedence\s*=\s*"override"/m', $block) === 1),
		];
	}//end annotation()
}//end class
