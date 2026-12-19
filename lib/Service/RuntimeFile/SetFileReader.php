<?php

/**
 * Read a token set's files from the release or from the runtime store.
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
 * @spec openspec/specs/runtime-file-storage/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service\RuntimeFile;

/**
 * The one rule every reader of a set's stylesheet follows.
 *
 * An uploaded set's id starts with `custom-` and its files live in the
 * runtime store. Every other set ships with the release. Readers that are
 * also used without a store (the docs build, hand-built unit tests) pass
 * null and get the release only, which is what they had before.
 *
 * Kept in one place so the readers do not each carry a copy of the branch.
 *
 * @spec openspec/specs/runtime-file-storage/spec.md
 */
class SetFileReader {

	/**
	 * Names that belong to an uploaded set.
	 */
	/**
	 * How recently a release file may have changed before its stat is trusted.
	 *
	 * @var int
	 */
	private const RACY_SECONDS = 2;

	private const UPLOADED = '#^css/tokens/(?:dark/)?custom-[a-z0-9-]+\.css$#';

	/**
	 * Read a set file.
	 *
	 * @param string $appPath The app directory.
	 * @param string $name The app-relative name, such as `css/tokens/utrecht.css`.
	 * @param RuntimeFileStore|null $store The runtime store, or null for the release only.
	 *
	 * @return string|null The content, or null when the file does not exist.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function read(string $appPath, string $name, RuntimeFileStore|null $store): string|null {
		if ($store !== null && preg_match(self::UPLOADED, $name) === 1) {
			return $store->read(name: $name);
		}

		$path = (new AppFilePath())->join(root: $appPath, name: $name);
		if ($path === null) {
			return null;
		}

		return (new LocalFile())->contents(path: $path);
	}//end read()

	/**
	 * A fingerprint that changes whenever the file's content changes.
	 *
	 * An uploaded file is hashed: the store gives no cheaper signal. A release
	 * file is identified by its size, modification time and inode instead of
	 * its content, so a caller that keys a cache on every shipped set (about
	 * 9 MB of CSS) does not read and hash all of them on each request; an
	 * edit or a replaced file changes at least one of the three, except an
	 * edit within the same second at the same size, which is why a file
	 * changed in the last seconds is still hashed.
	 *
	 * @param string $appPath The app directory.
	 * @param string $name The app-relative name, such as `css/tokens/utrecht.css`.
	 * @param RuntimeFileStore|null $store The runtime store, or null for the release only.
	 *
	 * @return string The fingerprint; the same value for a missing file every time.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function fingerprint(string $appPath, string $name, ?RuntimeFileStore $store): string {
		if ($store !== null && preg_match(self::UPLOADED, $name) === 1) {
			return 'content:' . hash('xxh3', (string)$store->read(name: $name));
		}

		$path = (new AppFilePath())->join(root: $appPath, name: $name);
		if ($path === null) {
			return 'missing';
		}

		return $this->fileFingerprint(path: $path);
	}//end fingerprint()

	/**
	 * The fingerprint of a file on disk.
	 *
	 * @param string $path The file's path.
	 *
	 * @return string `missing` for a missing file, the content hash for a file changed within the last seconds, else its size, time and inode.
	 */
	private function fileFingerprint(string $path): string {
		clearstatcache(true, $path);
		if (is_file($path) === false) {
			return 'missing';
		}

		$stat = stat($path);
		if ($stat === false) {
			return 'missing';
		}

		// A file changed within the last seconds may change again within the
		// same second at the same size, which the stat cannot tell apart (git's
		// "racy" case): hash such a fresh file. A release file is old.
		if ((time() - $stat['mtime']) < self::RACY_SECONDS) {
			return 'content:' . hash('xxh3', (string)(new LocalFile())->contents(path: $path));
		}

		return 'file:' . $stat['size'] . ':' . $stat['mtime'] . ':' . $stat['ino'];
	}//end fileFingerprint()

	/**
	 * Whether a set file exists.
	 *
	 * @param string $appPath The app directory.
	 * @param string $name The app-relative name.
	 * @param RuntimeFileStore|null $store The runtime store, or null for the release only.
	 *
	 * @return bool True when it does.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function exists(string $appPath, string $name, ?RuntimeFileStore $store): bool {
		if ($store !== null && preg_match(self::UPLOADED, $name) === 1) {
			return $store->exists(name: $name);
		}

		return is_file(rtrim($appPath, '/') . '/' . $name);
	}//end exists()

	/**
	 * The file names in one directory, shipped and uploaded, without duplicates.
	 *
	 * @param string $appPath The app directory.
	 * @param string $directory An app-relative directory such as `css/tokens`.
	 * @param RuntimeFileStore|null $store The runtime store, or null for the release only.
	 *
	 * @return array<int, string> Base names such as `utrecht.css`, sorted.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function fileNames(string $appPath, string $directory, ?RuntimeFileStore $store): array {
		$directory = trim($directory, '/');
		$names = $this->shippedNames(directory: rtrim($appPath, '/') . '/' . $directory);

		if ($store !== null) {
			foreach ($store->listDirectory(directory: $directory) as $name) {
				$names[] = basename($name);
			}
		}

		$names = array_values(array_unique($names));
		sort($names);

		return $names;
	}//end fileNames()

	/**
	 * The base names of the files in one release directory.
	 *
	 * @param string $directory The absolute directory.
	 *
	 * @return array<int, string> Base names, in glob order.
	 */
	private function shippedNames(string $directory): array {
		$paths = glob($directory . '/*');
		if ($paths === false) {
			return [];
		}

		return array_values(array_map(basename(...), array_filter($paths, is_file(...))));
	}//end shippedNames()

	/**
	 * What a set's dark variant declares, or nothing when it ships none.
	 *
	 * Read from the committed `css/tokens/dark/<id>.css`, the file a dark
	 * page gets: {@see DarkPaletteService} wrote it (or, for the high contrast
	 * set, a person did), so these are thematiq's own dark values and no
	 * second derivation. The file states its declarations twice, for the
	 * system preference and for Nextcloud's explicit dark theme; the explicit
	 * block is read. A token the dark variant leaves out keeps its light
	 * value, as it does in the browser.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The set id.
	 * @param RuntimeFileStore|null $store Where uploaded sets live.
	 *
	 * @return array<string, string> Declaration name => dark value.
	 *
	 * @spec openspec/specs/runtime-file-storage/spec.md
	 */
	public function darkDeclarations(string $appPath, string $id, RuntimeFileStore|null $store): array {
		$css = (string)$this->read(appPath: $appPath, name: 'css/tokens/dark/' . $id . '.css', store: $store);
		$start = strpos($css, 'body[data-theme-dark]');
		if ($start === false) {
			return [];
		}

		$open = strpos($css, '{', $start);
		$close = strpos($css, '}', (int)$open);
		if ($open === false || $close === false) {
			return [];
		}

		preg_match_all('/(--[\w-]+)\s*:\s*([^;]+);/', substr($css, ($open + 1), ($close - $open - 1)), $matches, PREG_SET_ORDER);

		$declared = [];
		foreach ($matches as $match) {
			$declared[$match[1]] = trim($match[2]);
		}

		return $declared;
	}//end darkDeclarations()
}//end class
