<?php

/**
 * The Europe open source illustration keeps its credit in SOURCE.md and REUSE.toml.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md#requirement-la-frankendesk-draws-the-europe-open-source-illustration-on-its-page-ground
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use OCA\Thematiq\Service\ReuseLicences;
use PHPUnit\Framework\TestCase;

/**
 * The picture is MijnBureau's (Ministerie van BZK) under EUPL-1.2, not ours: every
 * illustration file must say so in both places a reader looks.
 */
final class IllustrationCreditTest extends TestCase {

	/**
	 * The holder, as REUSE.toml spells it out.
	 */
	private const HOLDER = 'Ministerie van Binnenlandse Zaken en Koninkrijksrelaties (MijnBureau)';

	/**
	 * The app root.
	 *
	 * @return string The path.
	 */
	private function root(): string {
		return dirname(__DIR__, 2);
	}//end root()

	/**
	 * The illustration files, repository-relative, SOURCE.md left out.
	 *
	 * @return string[] The paths.
	 */
	private function illustrations(): array {
		$files = [];
		foreach ((array)glob($this->root() . '/img/illustrations/*') as $path) {
			if (basename((string)$path) !== 'SOURCE.md') {
				$files[] = 'img/illustrations/' . basename((string)$path);
			}
		}

		return $files;
	}//end illustrations()

	/**
	 * SOURCE.md credits MijnBureau (Ministerie van BZK) and names EUPL-1.2.
	 *
	 * @return void
	 */
	public function testSourceNamesTheHolderAndTheLicence(): void {
		$source = (string)file_get_contents($this->root() . '/img/illustrations/SOURCE.md');

		$this->assertStringContainsString(needle: 'Illustration: MijnBureau (Ministerie van BZK), EUPL-1.2.', haystack: $source);
		$this->assertStringContainsString(needle: self::HOLDER, haystack: $source);
		$this->assertMatchesRegularExpression(pattern: '/\| Licence \| EUPL-1\.2\b/', string: $source);
	}//end testSourceNamesTheHolderAndTheLicence()

	/**
	 * REUSE.toml states EUPL-1.2 for every illustration file by an override, so the blanket's copyright line does not reach it.
	 *
	 * @return void
	 */
	public function testReuseStatesEuplForEveryIllustration(): void {
		$licences = new ReuseLicences();
		$annotations = $licences->annotations(appPath: $this->root());
		$files = $this->illustrations();

		$this->assertNotEmpty(actual: $files);
		foreach ($files as $file) {
			$this->assertSame(
				expected: ['licence' => 'EUPL-1.2', 'stated' => true],
				actual: $licences->licenceOf(file: $file, annotations: $annotations),
				message: $file
			);
		}
	}//end testReuseStatesEuplForEveryIllustration()

	/**
	 * The REUSE.toml annotation that names the illustrations names MijnBureau (Ministerie van BZK) as a copyright holder.
	 *
	 * @return void
	 */
	public function testReuseNamesTheHolder(): void {
		$toml = (string)file_get_contents($this->root() . '/REUSE.toml');
		$blocks = preg_split(pattern: '/^\[\[annotations\]\]$/m', subject: $toml);
		$found = null;
		foreach ((array)$blocks as $block) {
			if (str_contains((string)$block, 'img/illustrations/') === true) {
				$found = (string)$block;
			}
		}

		$this->assertNotNull(actual: $found);
		$this->assertStringContainsString(needle: '"' . self::HOLDER . '"', haystack: $found);
		$this->assertMatchesRegularExpression(pattern: '/^SPDX-License-Identifier = "EUPL-1\.2"$/m', string: $found);
		foreach ($this->illustrations() as $file) {
			$this->assertStringContainsString(needle: '"' . $file . '"', haystack: $found, message: $file);
		}
	}//end testReuseNamesTheHolder()
}//end class
