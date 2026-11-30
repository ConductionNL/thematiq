<?php

/**
 * Thematiq Token Set Notes.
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
 * @spec openspec/changes/kvk-role-mapping/specs/token-reference/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * A set's hand-written notes, `docs/reference/token-set-notes/<id>.md`: the reasoning a page
 * of generated rows cannot carry, such as how upstream tokens map onto Nextcloud's roles.
 *
 * @spec openspec/changes/kvk-role-mapping/specs/token-reference/spec.md#requirement-a-reference-page-carries-the-sets-notes
 */
class TokenSetNotes {

	/**
	 * Where the notes live, under the app root.
	 *
	 * @var string
	 */
	private const DIR = '/docs/reference/token-set-notes/';

	/**
	 * The notes of one set, trimmed, or the empty string when it has none. The file is
	 * found in the directory's listing, so a set id never becomes part of a path.
	 *
	 * @param string $appPath The app root.
	 * @param string $id The set id.
	 *
	 * @return string Markdown.
	 *
	 * @spec openspec/changes/kvk-role-mapping/specs/token-reference/spec.md#requirement-a-reference-page-carries-the-sets-notes
	 */
	public function read(string $appPath, string $id): string {
		$files = glob($appPath . self::DIR . '*.md');
		if ($files === false) {
			return '';
		}

		foreach ($files as $file) {
			if (basename($file, '.md') === $id) {
				return trim((string)file_get_contents($file));
			}
		}

		return '';
	}//end read()
}//end class
