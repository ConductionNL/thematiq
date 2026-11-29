<?php

/**
 * Server-side translations never get named placeholders as parameters.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/environment-marker/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Templates;

use PHPUnit\Framework\TestCase;

/**
 * Nextcloud's server-side IL10N::t() fills its parameters with vsprintf, so a
 * '{name}' in the text stays literal when the value is passed as a parameter
 * array: the environment page read "Environment: {environment}, set in
 * config.php" and "carries the marker {marker}" on a live instance. Named
 * placeholders are only filled by the browser's t(). On the server the text is
 * translated first and the value put in with str_replace(). Unit tests that
 * mock IL10N with a '{key}' substituting callback cannot see this, hence a
 * static guard over lib/ and templates/.
 */
class ServerTranslationPlaceholdersTest extends TestCase {

	/**
	 * A t() call (literal text or an expression) whose parameter array has named keys.
	 */
	private const PATTERN = "/->t\\(\\s*(?:text:\\s*)?('(?:[^'\\\\]|\\\\.)*'|[A-Za-z_:\$>\\[\\]()\\-0-9 ]+?)"
		. "\\s*,\\s*(?:parameters:\\s*)?\\[\\s*'[A-Za-z_]+'\\s*=>/s";

	/**
	 * No PHP file passes named parameters (a {placeholder}'s value) to a server-side t().
	 *
	 * @return void
	 */
	public function testNoNamedPlaceholderIsPassedAsAParameter(): void {
		$root = dirname(__DIR__, 3);
		$found = [];
		foreach (['lib', 'templates'] as $dir) {
			$files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($root . '/' . $dir));
			foreach ($files as $file) {
				if ($file->isFile() === false || $file->getExtension() !== 'php') {
					continue;
				}

				$source = (string)file_get_contents($file->getPathname());
				if (preg_match_all(self::PATTERN, $source, $matches) > 0) {
					foreach ($matches[1] as $text) {
						$found[] = substr($file->getPathname(), strlen($root) + 1) . ': ' . $text;
					}
				}
			}
		}

		$this->assertSame(
			expected: [],
			actual: $found,
			message: 'Server-side t() leaves {placeholders} literal: translate the text, then str_replace() the value.'
		);
	}//end testNoNamedPlaceholderIsPassedAsAParameter()

	/**
	 * The guard's pattern catches the form it is there for.
	 *
	 * @return void
	 */
	public function testThePatternCatchesAParameterArray(): void {
		$this->assertSame(expected: 1, actual: preg_match(self::PATTERN, "\$l->t('Environment: {environment}', ['environment' => \$x])"));
		$this->assertSame(expected: 0, actual: preg_match(self::PATTERN, "str_replace('{environment}', \$x, \$l->t('Environment: {environment}'))"));
		$this->assertSame(expected: 1, actual: preg_match(self::PATTERN, "\$this->l10n->t(self::REFUSALS[0], ['set' => \$set])"));
		$this->assertSame(expected: 0, actual: preg_match(self::PATTERN, "\$l->t('%s files', [\$n])"));
	}//end testThePatternCatchesAParameterArray()
}//end class
