<?php

/**
 * Nldesign CSS Source.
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
 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Service\RuntimeFile\AppFilePath;

/**
 * Reads files under an app root and scans CSS source for `--nldesign-*` names.
 *
 * Stateless: the token-set vocabulary audit uses it for every file it reads.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
 */
class NldesignCssSource {

	/**
	 * Read a file, returning an empty string when it is absent or unreadable.
	 *
	 * @param string $appPath The app root path the file must lie under.
	 * @param string $filePath The absolute file path.
	 *
	 * @return string The file contents.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 */
	public function read(string $appPath, string $filePath): string {
		$real = (new AppFilePath())->within(root: $appPath, path: $filePath);
		if ($real === null) {
			return '';
		}

		$content = file_get_contents($real);
		if ($content === false) {
			return '';
		}

		return $content;
	}//end read()

	/**
	 * Strip CSS comments so a commented-out token never counts (same approach
	 * as `TokenCssShapeTest` and `CustomTokenSetValidator`).
	 *
	 * @param string $css The CSS source.
	 *
	 * @return string The comment-free CSS.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 */
	public function stripComments(string $css): string {
		return (string)preg_replace('#/\*.*?\*/#s', '', $css);
	}//end stripComments()

	/**
	 * Every `--nldesign-*` name appearing anywhere in the given CSS,
	 * declarations AND `var()` references alike, since a name a layer reads is
	 * just as much part of the vocabulary as a name a layer defaults.
	 *
	 * @param string $css The CSS source.
	 *
	 * @return array<int, string> The token names (may contain duplicates).
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 */
	public function nldesignNames(string $css): array {
		// Same character class CssParserService::parseDeclarations() uses
		// (`[\w-]+`), so a camelCase name is scanned into the vocabulary exactly
		// as it is parsed out of a token set. Narrowing this to lowercase made
		// nijmegen's upstream `--nldesign-tokenSetOrder-0` metadata leak read as
		// "declared but unknown" for the wrong reason.
		$stripped = $this->stripComments(css: $css);
		if (preg_match_all('/--nldesign-[A-Za-z0-9_-]+/', $stripped, $matches) === 0) {
			return [];
		}

		return $matches[0];
	}//end nldesignNames()
}//end class
