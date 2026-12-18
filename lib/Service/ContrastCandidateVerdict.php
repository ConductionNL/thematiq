<?php

/**
 * Candidate colour contrast verdict.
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
 * @spec openspec/specs/app-token-set-selection/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * One candidate colour's verdict against a background. Split from ContrastService.
 *
 * @spec openspec/specs/app-token-set-selection/spec.md
 */
final class ContrastCandidateVerdict {

	/**
	 * Constructor.
	 *
	 * @param ContrastService $contrast The service measuring the ratio.
	 */
	public function __construct(
		private readonly ContrastService $contrast,
	) {
	}//end __construct()

	/**
	 * One candidate's verdict: text at 4.5:1, anything else at 3:1; an
	 * unmeasurable value is unevaluated, never passing. A translucent candidate
	 * is measured blended over the background.
	 *
	 * @param array{name: string, role: string, value: string} $candidate The candidate.
	 * @param string $background The background colour.
	 *
	 * @return array<string, mixed> The verdict.
	 *
	 * @spec openspec/specs/app-token-set-selection/spec.md
	 */
	public function verdictOf(array $candidate, string $background): array {
		$threshold = $this->threshold(role: $candidate['role']);
		$measured = $this->contrast->measure(foreground: (string)$candidate['value'], background: $background);
		if ($measured === null) {
			return $this->unevaluated(name: $candidate['name'], threshold: $threshold);
		}

		$ratio = round($measured, 2);

		return [
			'name' => $candidate['name'],
			'ratio' => $ratio,
			'threshold' => $threshold,
			'level' => 'AA',
			'pass' => ($ratio >= $threshold),
		];
	}//end verdictOf()

	/**
	 * The ratio a candidate of a role has to reach: text 4.5, anything else 3.
	 *
	 * @param string $role The candidate's role.
	 *
	 * @return float The threshold.
	 */
	private function threshold(string $role): float {
		if ($role === 'text') {
			return ContrastService::ROLE_TEXT_THRESHOLD;
		}

		return ContrastService::ROLE_UI_THRESHOLD;
	}//end threshold()

	/**
	 * The verdict of a candidate whose value cannot be measured.
	 *
	 * @param string $name The candidate's name.
	 * @param float $threshold The ratio it had to reach.
	 *
	 * @return array<string, mixed> The verdict.
	 */
	private function unevaluated(string $name, float $threshold): array {
		return [
			'name' => $name,
			'ratio' => null,
			'threshold' => $threshold,
			'level' => 'AA',
			'pass' => false,
			'unevaluated' => true,
		];
	}//end unevaluated()
}//end class
