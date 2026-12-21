<?php

/**
 * The metadata and pair matrix sections of the Markdown compliance report.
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
 * @spec openspec/specs/compliance-evidence/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Writes the report's metadata block and its pair matrix as Markdown lines.
 *
 * @spec openspec/specs/compliance-evidence/spec.md
 */
final class ComplianceMarkdownSections {

	/**
	 * The Markdown metadata section.
	 *
	 * @param array<string, mixed> $meta The report metadata.
	 *
	 * @return array<int, string>
	 *
	 * @spec openspec/specs/compliance-evidence/spec.md
	 */
	public function metadata(array $meta): array {
		return [
			'## Metadata',
			'',
			'- Instance id: ' . $meta['instanceId'],
			'- Instance URL: ' . $meta['instanceUrl'],
			'- nldesign app version: ' . $meta['appVersion'],
			'- Nextcloud version: ' . $meta['nextcloudVersion'],
			'- Active token set: ' . $this->tokenSetLabel(tokenSet: $meta['tokenSet']),
			'- Design system: ' . $meta['designSystem'],
			'- Generated at: ' . $meta['generatedAt'],
			'- Custom overrides SHA-256: ' . $meta['overridesHash'],
			'- Custom overrides counted: ' . $meta['overridesCount'],
			'',
		];
	}//end metadata()

	/**
	 * The active token set as `id ("name", version v)`.
	 *
	 * @param array<string, mixed> $tokenSet The set's `id`, `name` and `version`.
	 *
	 * @return string
	 */
	private function tokenSetLabel(array $tokenSet): string {
		return $tokenSet['id'] . ' ("' . $tokenSet['name'] . '", version ' . $tokenSet['version'] . ')';
	}//end tokenSetLabel()

	/**
	 * The Markdown pair matrix, followed by the notes of the pairs that carry one.
	 *
	 * @param array<int, array<string, mixed>> $pairs The evaluated pairs.
	 *
	 * @return array<int, string>
	 *
	 * @spec openspec/specs/compliance-evidence/spec.md
	 */
	public function pairs(array $pairs): array {
		$lines = [
			'## Pair matrix (' . count($pairs) . ' pairs)',
			'',
			'| # | Foreground | Background | FG value | BG value | Ratio | Threshold | Basis | Verdict |',
			'|---|------------|------------|----------|----------|------:|----------:|-------|:-------:|',
		];
		foreach ($pairs as $index => $pair) {
			$lines[] = $this->pairRow(number: ($index + 1), pair: $pair);
		}

		$lines[] = '';
		$notes = $this->notes(pairs: $pairs);
		if ($notes !== []) {
			array_push($lines, '### Notes', '', ...$notes);
			$lines[] = '';
		}

		return $lines;
	}//end pairs()

	/**
	 * The notes of the pairs that carry one, each naming its pair's number.
	 *
	 * @param array<int, array<string, mixed>> $pairs The evaluated pairs.
	 *
	 * @return array<int, string>
	 */
	private function notes(array $pairs): array {
		$notes = [];
		foreach ($pairs as $index => $pair) {
			if ($pair['note'] !== null) {
				$notes[] = '- Pair ' . ($index + 1) . ': ' . $pair['note'];
			}
		}

		return $notes;
	}//end notes()

	/**
	 * One row of the Markdown pair matrix.
	 *
	 * @param int $number The pair's number, from 1.
	 * @param array<string, mixed> $pair The evaluated pair.
	 *
	 * @return string
	 */
	private function pairRow(int $number, array $pair): string {
		$cells = new ContrastReportCells();

		return sprintf(
			'| %d | `%s` | `%s` | %s | %s | %s | %s | %s | %s |',
			$number,
			$pair['foreground'],
			$pair['background'],
			($pair['foregroundValue'] ?? '—'),
			($pair['backgroundValue'] ?? '—'),
			$cells->ratio(ratio: $pair['ratio']),
			$cells->threshold(threshold: $pair['threshold']),
			$pair['basis'],
			$pair['verdict']
		);
	}//end pairRow()
}//end class
