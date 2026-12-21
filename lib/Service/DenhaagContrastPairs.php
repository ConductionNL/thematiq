<?php

/**
 * Contrast pairs for the text the Den Haag components draw.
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
 * @spec openspec/specs/token-set-contrast-audit/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use Closure;

/**
 * Measures the text pairs of the Den Haag mijn-omgeving components for a set.
 *
 * A portal links `css/public-bridge.css` before the token set, so the
 * declarations this reads are the defaults, then the bridge, then the set,
 * in that order. Most values are `var()` chains through the bridge, so they
 * are resolved here before they are measured. A pair whose colours do not
 * resolve to literals is `unevaluated`, which never passes.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md
 */
class DenhaagContrastPairs {

	/**
	 * WCAG AA text-contrast threshold.
	 */
	public const AA_TEXT = 4.5;

	/**
	 * The page background a component sits on, when a pair names none.
	 */
	public const PAGE = '--nldesign-color-background';

	/**
	 * The report section's explanation, under its heading.
	 *
	 * @var list<string>
	 */
	private const REPORT_INTRO = [
		'The text the Den Haag mijn-omgeving components draw, and the site header title and',
		'footer text, measured as a portal sees it:',
		'`css/systems/nldesign/defaults.css`, then `css/public-bridge.css`, then the set.',
		'Threshold 4.5:1 for every pair. These pairs are reported; they are not part of',
		'the verdict above.',
	];

	/**
	 * The pairs: name => [foreground property, background property].
	 *
	 * Design D3 of the change, in its order.
	 */
	public const PAIRS = [
		'step-current' => ['--denhaag-step-marker-current-color', '--denhaag-step-marker-current-background-color'],
		'step-checked' => ['--denhaag-step-marker-checked-color', '--denhaag-step-marker-checked-background-color'],
		'step-not-checked' => ['--denhaag-step-marker-not-checked-color', self::PAGE],
		'case-title' => ['--denhaag-case-card-title-color', '--denhaag-case-card-background-color'],
		'case-subtitle' => ['--denhaag-case-card-subtitle-color', '--denhaag-case-card-background-color'],
		'action-date-warning' => ['--denhaag-action-date-warning-color', '--denhaag-action-background-color'],
		'badge-neutral' => ['--nl-data-badge-neutral-color', '--nl-data-badge-neutral-background-color'],
		'badge-success' => ['--nl-data-badge-success-color', '--nl-data-badge-success-background-color'],
		'badge-warning' => ['--nl-data-badge-warning-color', '--nl-data-badge-warning-background-color'],
		'badge-error' => ['--nl-data-badge-error-color', '--nl-data-badge-error-background-color'],
		'nav-link' => ['--denhaag-side-navigation-link-color', self::PAGE],
		'nav-link-active' => ['--denhaag-side-navigation-link-active-color', self::PAGE],
		'file-link' => ['--denhaag-file-link-color', self::PAGE],
		'header-title' => ['--tilburg-header-logo-text-color', '--tilburg-header-background-color'],
		'footer-text' => ['--tilburg-footer-color', '--tilburg-footer-background-color'],
	];

	/**
	 * How deep a var() chain may go before it counts as unresolvable.
	 */
	private const MAX_DEPTH = 40;

	/**
	 * How each parenthesis moves the nesting level while a call is scanned.
	 *
	 * @var array<string, int>
	 */
	private const PAREN_STEP = ['(' => 1, ')' => -1];

	/**
	 * Constructor.
	 *
	 * @param ContrastService $contrast The WCAG contrast service.
	 * @param ColourFunctionEvaluator $functions Turns hsl() and color-mix() into hex.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	public function __construct(
		private readonly ContrastService $contrast = new ContrastService(),
		private readonly ColourFunctionEvaluator $functions = new ColourFunctionEvaluator(),
	) {
	}//end __construct()

	/**
	 * Measure every pair over the given cascade.
	 *
	 * @param array<string, string> $declarations Defaults, then the bridge, then the set, merged in that order.
	 *
	 * @return array<string, array{foreground: string, background: string, ratio: float|null, verdict: string}> The pairs by name.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	public function pairs(array $declarations): array {
		$page = $this->resolve(declarations: $declarations, name: self::PAGE);
		if ($page === null) {
			$page = '#ffffff';
		}

		$results = [];
		foreach (self::PAIRS as $pair => [$foreground, $background]) {
			$results[$pair] = $this->pairResult(
				declarations: $declarations,
				pair: ['foreground' => $foreground, 'background' => $background, 'page' => $page]
			);
		}

		return $results;
	}//end pairs()

	/**
	 * The measured result of one pair.
	 *
	 * @param array<string, string> $declarations The cascade.
	 * @param array{foreground: string, background: string, page: string} $pair The foreground property, the
	 *     background property and the page colour the pair is measured on.
	 *
	 * @return array{foreground: string, background: string, ratio: float|null, verdict: string} The result.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	private function pairResult(array $declarations, array $pair): array {
		$foreground = $pair['foreground'];
		$background = $pair['background'];
		$page = $pair['page'];
		$fgValue = $this->resolve(declarations: $declarations, name: $foreground);
		$bgValue = $page;
		if ($background !== self::PAGE) {
			$bgValue = $this->resolve(declarations: $declarations, name: $background);
		}

		$ratio = null;
		if ($fgValue !== null && $bgValue !== null) {
			$ratio = $this->contrast->measure(foreground: $fgValue, background: $bgValue, page: $page);
		}

		return ['foreground' => $foreground, 'background' => $background] + $this->verdict(ratio: $ratio);
	}//end pairResult()

	/**
	 * The rounded ratio and its verdict against AA text contrast.
	 *
	 * @param float|null $ratio The measured ratio, null when a colour did not resolve.
	 *
	 * @return array{ratio: float|null, verdict: string} The ratio and `pass`, `fail` or `unevaluated`.
	 */
	private function verdict(?float $ratio): array {
		if ($ratio === null) {
			return ['ratio' => null, 'verdict' => 'unevaluated'];
		}

		$ratio = round($ratio, 2);
		if ($ratio >= self::AA_TEXT) {
			return ['ratio' => $ratio, 'verdict' => 'pass'];
		}

		return ['ratio' => $ratio, 'verdict' => 'fail'];
	}//end verdict()

	/**
	 * The Den Haag component pairs section of the contrast report.
	 *
	 * @param array<int, array<string, mixed>> $rows The audit rows.
	 *
	 * @return array<int, string> The report lines.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	public function reportLines(array $rows): array {
		$lines = self::reportHead();
		foreach ($rows as $row) {
			$lines[] = $this->rowLine(row: $row);
		}

		$lines[] = '';

		return $lines;
	}//end reportLines()

	/**
	 * The section's heading, explanation and table head.
	 *
	 * @return list<string> The lines.
	 */
	private static function reportHead(): array {
		return [
			'## Den Haag component pairs',
			'',
			...self::REPORT_INTRO,
			'',
			'Pairs: ' . implode(', ', array_keys(self::PAIRS)) . '.',
			'',
			'| Token set | pass | fail | unevaluated | Below 4.5:1 or unevaluated |',
			'|-----------|-----:|-----:|------------:|----------------------------|',
		];
	}//end reportHead()

	/**
	 * One token set's table row of the report: its counts and the pairs below the threshold.
	 *
	 * @param array<string, mixed> $row The audit row.
	 *
	 * @return string The table row.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	private function rowLine(array $row): string {
		[$counts, $named] = $this->tally(pairs: ($row['denhaag'] ?? []));

		return sprintf(
			'| %s | %d | %d | %d | %s |',
			$row['id'],
			$counts['pass'],
			$counts['fail'],
			$counts['unevaluated'],
			implode(', ', $named)
		);
	}//end rowLine()

	/**
	 * Count a set's pair verdicts and name the pairs that did not pass, with their ratio.
	 *
	 * @param array<string, array{verdict: string, ratio: float|null}> $pairs The set's pair results.
	 *
	 * @return array{0: array<string, int>, 1: list<string>} The counts per verdict and the named pairs.
	 */
	private function tally(array $pairs): array {
		$counts = ['pass' => 0, 'fail' => 0, 'unevaluated' => 0];
		$named = [];
		foreach ($pairs as $pair => $result) {
			$counts[$result['verdict']]++;
			if ($result['verdict'] !== 'pass') {
				$named[] = $pair . ' ' . (new ContrastReportCells())->ratio(ratio: $result['ratio']);
			}
		}

		return [$counts, $named];
	}//end tally()

	/**
	 * Resolve one property to a literal through its var() chain.
	 *
	 * @param array<string, string> $declarations The cascade.
	 * @param string $name The property name.
	 *
	 * @return string|null The literal, or null when the chain does not end in one.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	public function resolve(array $declarations, string $name): ?string {
		if (isset($declarations[$name]) === false) {
			return null;
		}

		$literal = $this->resolveValue(declarations: $declarations, step: ['value' => $declarations[$name], 'depth' => 0]);
		if ($literal === null) {
			return null;
		}

		return $this->functions->evaluate(value: $literal);
	}//end resolve()

	/**
	 * Replace the first var() in a value, then the rest, until none is left.
	 *
	 * A var() fallback may hold parentheses of its own (`rgba(...)`), so the
	 * call is cut out by counting parentheses rather than by a pattern.
	 *
	 * @param array<string, string> $declarations The cascade.
	 * @param array{value: string, depth: int} $step The raw value and how many substitutions deep this is.
	 *
	 * @return string|null The literal value, or null when a reference cannot be resolved.
	 */
	private function resolveValue(array $declarations, array $step): ?string {
		if (strpos($step['value'], 'var(') === false) {
			return trim($step['value']);
		}

		$next = $this->substituteFirst(declarations: $declarations, step: $step);
		if ($next === null) {
			return null;
		}

		return $this->resolveValue(declarations: $declarations, step: ['value' => $next, 'depth' => ($step['depth'] + 1)]);
	}//end resolveValue()

	/**
	 * Replace the first var() call in a value with its resolved value.
	 *
	 * @param array<string, string> $declarations The cascade.
	 * @param array{value: string, depth: int} $step The raw value and how many substitutions deep this is.
	 *
	 * @return string|null The value with that call replaced, or null when it cannot be resolved.
	 */
	private function substituteFirst(array $declarations, array $step): ?string {
		$start = (int) strpos($step['value'], 'var(');
		$call = $this->callAt(step: $step, start: $start);
		if ($call === null) {
			return null;
		}

		$replacement = $this->firstResolved(
			candidates: $this->candidateValues(declarations: $declarations, call: $call),
			resolve: $this->resolver(declarations: $declarations, depth: $step['depth'])
		);
		if ($replacement === null) {
			return null;
		}

		return substr($step['value'], 0, $start) . $replacement . substr($step['value'], ($call[0] + 1));
	}//end substituteFirst()

	/**
	 * The closure that resolves one candidate one substitution deeper.
	 *
	 * @param array<string, string> $declarations The cascade.
	 * @param int $depth How many substitutions deep the caller is.
	 *
	 * @return Closure Resolves a candidate to a literal, or null.
	 */
	private function resolver(array $declarations, int $depth): Closure {
		$deeper = ($depth + 1);

		return fn (string $candidate): string|null => $this->resolveValue(
			declarations: $declarations,
			step: ['value' => $candidate, 'depth' => $deeper]
		);
	}//end resolver()

	/**
	 * The var() call at an offset, unless the substitutions are too deep.
	 *
	 * @param array{value: string, depth: int} $step The value and how many substitutions deep this is.
	 * @param int $start Where `var(` starts.
	 *
	 * @return array{0: int, 1: string, 2: string|null}|null The cut call, or null when too deep or malformed.
	 */
	private function callAt(array $step, int $start): array|null {
		if ($step['depth'] > self::MAX_DEPTH) {
			return null;
		}

		return $this->cutCall(value: $step['value'], start: $start);
	}//end callAt()

	/**
	 * The values to try for a var() call: the reference's value, then the fallback.
	 *
	 * @param array<string, string> $declarations The cascade.
	 * @param array{0: int, 1: string, 2: string|null} $call The cut call.
	 *
	 * @return array<int, string|null> The values in order.
	 */
	private function candidateValues(array $declarations, array $call): array {
		return [($declarations[$call[1]] ?? null), $call[2]];
	}//end candidateValues()

	/**
	 * The first candidate value that resolves to a literal.
	 *
	 * @param array<int, string|null> $candidates The values to try in order: the reference's value, then the fallback.
	 * @param Closure $resolve Resolves one candidate to a literal, or null.
	 *
	 * @return string|null The literal of the first candidate that resolves, or null when none does.
	 */
	private function firstResolved(array $candidates, Closure $resolve): ?string {
		foreach ($candidates as $candidate) {
			if ($candidate === null) {
				continue;
			}

			$resolved = $resolve($candidate);
			if ($resolved !== null) {
				return $resolved;
			}
		}

		return null;
	}//end firstResolved()

	/**
	 * Cut one var() call out of a value.
	 *
	 * @param string $value The value.
	 * @param int $start Where `var(` starts.
	 *
	 * @return array{0: int, 1: string, 2: string|null}|null The closing parenthesis offset, the reference and the fallback, or null when malformed.
	 */
	private function cutCall(string $value, int $start): ?array {
		$open = ($start + 3);
		$scan = $this->scan(value: $value, open: $open);
		if ($scan['close'] === null) {
			return null;
		}

		return $this->callParts(value: $value, span: [$open, $scan['comma'], $scan['close']]);
	}//end cutCall()

	/**
	 * Walk a parenthesised call from its opening parenthesis: where it closes, and
	 * the first comma at its own level (the start of a var() fallback).
	 *
	 * @param string $value The value.
	 * @param int $open The offset of the opening parenthesis.
	 *
	 * @return array{close: int|null, comma: int|null} The closing parenthesis offset and the comma offset, each null when absent.
	 */
	private function scan(string $value, int $open): array {
		$level = 0;
		$comma = null;
		$length = strlen($value);
		for ($i = $open; $i < $length; $i++) {
			$level += (self::PAREN_STEP[$value[$i]] ?? 0);
			if ($level === 0) {
				return ['close' => $i, 'comma' => $comma];
			}

			if ($level === 1 && $value[$i] === ',') {
				$comma ??= $i;
			}
		}

		return ['close' => null, 'comma' => null];
	}//end scan()

	/**
	 * The reference and the fallback of a var() call whose parentheses were found.
	 *
	 * @param string                  $value The value holding the call.
	 * @param array<int, int|null>    $span  The offsets of the opening parenthesis, the first top-level comma (or null) and the closing parenthesis.
	 *
	 * @return array{0: int, 1: string, 2: string|null} The closing offset, the reference and the fallback.
	 */
	private function callParts(string $value, array $span): array {
		[$open, $comma, $close] = $span;
		$head     = substr($value, ($open + 1), (($comma ?? $close) - $open - 1));
		$fallback = null;
		if ($comma !== null) {
			$fallback = trim(substr($value, ($comma + 1), ($close - $comma - 1)));
		}

		return [$close, trim($head), $fallback];
	}//end callParts()
}//end class
