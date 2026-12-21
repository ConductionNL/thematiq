<?php

/**
 * Tests for ComplianceMarkdownSections.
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
 * @spec openspec/specs/compliance-evidence/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ComplianceMarkdownSections;
use PHPUnit\Framework\TestCase;

/**
 * The metadata block and the pair matrix are written as the Markdown report shows them.
 *
 * @covers \OCA\Thematiq\Service\ComplianceMarkdownSections
 * @uses   \OCA\Thematiq\Service\ContrastReportCells
 */
final class ComplianceMarkdownSectionsTest extends TestCase {

	/**
	 * One evaluated pair.
	 *
	 * @param string|null $note The pair's note.
	 * @param float|null $ratio The measured ratio, null when unevaluated.
	 *
	 * @return array<string, mixed>
	 */
	private static function pair(?string $note, ?float $ratio = 7.0): array {
		$pair = [
			'foreground' => '--fg',
			'background' => '--bg',
			'foregroundValue' => '#000000',
			'backgroundValue' => '#ffffff',
			'ratio' => $ratio,
			'threshold' => 4.5,
			'basis' => 'text',
			'verdict' => 'pass',
			'note' => $note,
		];
		if ($ratio === null) {
			$pair = array_merge($pair, ['foregroundValue' => null, 'backgroundValue' => null, 'verdict' => 'unevaluated']);
		}

		return $pair;
	}//end pair()

	/**
	 * The metadata section lists every field, and names the token set with its id, name and version.
	 *
	 * @return void
	 */
	public function testTheMetadataSectionListsEveryField(): void {
		$lines = (new ComplianceMarkdownSections())->metadata(meta: [
			'instanceId' => 'oc123',
			'instanceUrl' => 'https://cloud.example',
			'appVersion' => '1.2.3',
			'nextcloudVersion' => '34.0.0',
			'tokenSet' => ['id' => 'baarn', 'name' => 'Baarn', 'version' => '2.0'],
			'designSystem' => 'nldesign',
			'generatedAt' => '2026-12-21T21:00:00Z',
			'overridesHash' => 'abc',
			'overridesCount' => 3,
		]);

		$this->assertSame(
			expected: [
				'## Metadata',
				'',
				'- Instance id: oc123',
				'- Instance URL: https://cloud.example',
				'- nldesign app version: 1.2.3',
				'- Nextcloud version: 34.0.0',
				'- Active token set: baarn ("Baarn", version 2.0)',
				'- Design system: nldesign',
				'- Generated at: 2026-12-21T21:00:00Z',
				'- Custom overrides SHA-256: abc',
				'- Custom overrides counted: 3',
				'',
			],
			actual: $lines
		);
	}//end testTheMetadataSectionListsEveryField()

	/**
	 * The matrix numbers its pairs from 1, writes an unmeasured pair with dashes, and lists notes by pair number.
	 *
	 * @return void
	 */
	public function testThePairMatrixNumbersPairsAndListsNotesByNumber(): void {
		$lines = (new ComplianceMarkdownSections())->pairs(pairs: [self::pair(note: null), self::pair(note: 'Measured on white.', ratio: null)]);

		$this->assertSame(expected: '## Pair matrix (2 pairs)', actual: $lines[0]);
		$this->assertSame(expected: '| 1 | `--fg` | `--bg` | #000000 | #ffffff | 7.00:1 | 4.5:1 | text | pass |', actual: $lines[4]);
		$this->assertSame(expected: '| 2 | `--fg` | `--bg` | — | — | — | 4.5:1 | text | unevaluated |', actual: $lines[5]);
		$this->assertSame(expected: ['', '### Notes', '', '- Pair 2: Measured on white.', ''], actual: array_slice(array: $lines, offset: 6));
	}//end testThePairMatrixNumbersPairsAndListsNotesByNumber()

	/**
	 * Without a note there is no Notes heading.
	 *
	 * @return void
	 */
	public function testNoNotesMeansNoNotesHeading(): void {
		$lines = (new ComplianceMarkdownSections())->pairs(pairs: [self::pair(note: null)]);

		$this->assertSame(expected: [''], actual: array_slice(array: $lines, offset: 5));
	}//end testNoNotesMeansNoNotesHeading()
}//end class
