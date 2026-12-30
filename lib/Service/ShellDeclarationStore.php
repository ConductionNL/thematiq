<?php

/**
 * The declarations the shell roles read, kept for the active shipped set.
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
 * @spec openspec/specs/shell-tokens/spec.md#requirement-another-product-reads-the-active-shell-tokens
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;
use Throwable;

/**
 * Keeps the resolved declarations a shipped set paints its shell roles with.
 *
 * Every `GET /api/shell-tokens` parsed the nldesign defaults and the set's own
 * stylesheet (about 150 KB) and resolved every `var()` chain, only for the
 * role mapper to read some fifty names. For a shipped set those declarations
 * depend on the app version and two files only, so the names the mapper reads
 * are kept in appconfig under a key made of exactly those. A changed file, an
 * update or another set gives another key, and the next read resolves again.
 *
 * Uploaded (`custom-*`) sets live in app data and are always resolved.
 *
 * @spec openspec/specs/shell-tokens/spec.md#requirement-another-product-reads-the-active-shell-tokens
 */
final class ShellDeclarationStore {

	/**
	 * The appconfig key the declarations are kept under.
	 *
	 * @var string
	 */
	public const STORE_KEY = 'shell_declarations';

	/**
	 * The files a shipped set's declarations are resolved from, `%s` the set id.
	 *
	 * @var string[]
	 */
	private const INPUTS = ['css/systems/nldesign/defaults.css', 'css/tokens/%s.css'];

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Holds the kept declarations.
	 */
	public function __construct(
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * The set's declarations: the kept ones when their key still matches, else freshly resolved and kept.
	 *
	 * @param string $appPath The app directory.
	 * @param string $id The token set id.
	 * @param string[] $names The names to keep.
	 * @param callable(): array<string, string> $resolve Resolves the set's declarations.
	 *
	 * @return array<string, string> The declarations, limited to `$names` when they can be kept.
	 *
	 * @spec openspec/specs/shell-tokens/spec.md#requirement-another-product-reads-the-active-shell-tokens
	 */
	public function declarations(string $appPath, string $id, array $names, callable $resolve): array {
		$key = $this->keyFor(set: ['appPath' => $appPath, 'id' => $id], names: $names);
		if ($key === null) {
			return $resolve();
		}

		$kept = $this->kept(key: $key);
		if ($kept !== null) {
			return $kept;
		}

		$declarations = array_intersect_key($resolve(), array_flip($names));
		$this->keep(key: $key, declarations: $declarations);

		return $declarations;
	}//end declarations()

	/**
	 * The key a shipped set's declarations are kept under, or null when they must not be kept.
	 *
	 * @param array{appPath: string, id: string} $set The app directory and the token set id.
	 * @param string[] $names The names kept.
	 *
	 * @return string|null The key.
	 */
	private function keyFor(array $set, array $names): string|null {
		if (preg_match('/^[a-z0-9][a-z0-9-]*$/', $set['id']) !== 1 || str_starts_with(haystack: $set['id'], needle: 'custom-') === true) {
			return null;
		}

		$files = $this->fileStamps(set: $set);
		$version = $this->config->getAppValue(AppIdentity::APP_ID, 'installed_version', '');

		return md5((string)json_encode([$version, $set['id'], $names, $files]));
	}//end keyFor()

	/**
	 * The modification time and size of every file the declarations are read from.
	 *
	 * @param array{appPath: string, id: string} $set The app directory and the token set id.
	 *
	 * @return array<string, string> `time:size` per file name, or `missing`.
	 */
	private function fileStamps(array $set): array {
		$files = [];
		foreach (self::INPUTS as $input) {
			$name = sprintf($input, $set['id']);
			$path = rtrim($set['appPath'], '/') . '/' . $name;
			$files[$name] = 'missing';
			if (is_file($path) === true) {
				$files[$name] = (string)filemtime($path) . ':' . (string)filesize($path);
			}
		}

		return $files;
	}//end fileStamps()

	/**
	 * The declarations kept under this key, or null when none are.
	 *
	 * @param string $key The key.
	 *
	 * @return array<string, string>|null The declarations.
	 */
	private function kept(string $key): array|null {
		$stored = json_decode($this->config->getAppValue(AppIdentity::APP_ID, self::STORE_KEY, ''), true);
		if ($this->isStoredFor(stored: $stored, key: $key) === false) {
			return null;
		}

		$declarations = [];
		foreach ($stored['declarations'] as $name => $value) {
			if (is_string($name) === false || is_string($value) === false) {
				return null;
			}

			$declarations[$name] = $value;
		}

		return $declarations;
	}//end kept()

	/**
	 * Whether a stored value is the one kept under this key.
	 *
	 * @param mixed $stored The decoded stored value.
	 * @param string $key The key.
	 *
	 * @return bool True when it carries this key and a declarations list.
	 *
	 * @psalm-assert-if-true array{declarations: array<mixed>} $stored
	 */
	private function isStoredFor(mixed $stored, string $key): bool {
		return is_array($stored) === true && ($stored['key'] ?? null) === $key && is_array($stored['declarations'] ?? null) === true;
	}//end isStoredFor()

	/**
	 * Keep freshly resolved declarations; a failed write only means the next read resolves again.
	 *
	 * @param string $key The key.
	 * @param array<string, string> $declarations The declarations.
	 *
	 * @return void
	 */
	private function keep(string $key, array $declarations): void {
		try {
			$this->config->setAppValue(AppIdentity::APP_ID, self::STORE_KEY, (string)json_encode(['key' => $key, 'declarations' => $declarations]));
		} catch (Throwable) {
			return;
		}
	}//end keep()
}//end class
