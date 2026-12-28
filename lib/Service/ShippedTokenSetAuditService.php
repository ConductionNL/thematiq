<?php

/**
 * NL Design Shipped Token-Set Contrast Audit Service.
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
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-reproducible-contrast-report
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\ShippedTokenSetAuditServiceInterface;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use OCP\ICache;

/**
 * Audits the shipped token sets for WCAG contrast, reusing the existing
 * ContrastService WCAG relative-luminance math.
 *
 * The same "layer defaults.css under tokens/{id}.css" resolution used by the
 * runtime (TokenSetPreviewService) is applied here, so shipped-set auditing and
 * the runtime apply-dialog warning share one contrast contract. The service is
 * given an explicit app-root path (not an IAppManager) so both the runtime
 * (which passes the resolved app path) and the standalone PHPUnit inventory
 * gate (which passes the repository root) can call it without a Nextcloud
 * server.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 */
class ShippedTokenSetAuditService implements ShippedTokenSetAuditServiceInterface {

	/**
	 * The token pair `textRatio` compares, foreground first.
	 *
	 * NAMED RATHER THAN DESCRIBED, because a column called "text" invites the
	 * reader to assume body ink. It is not: it is the primary colour against
	 * the colour written ON the primary colour. A reviewer who read vng's
	 * 11.98 as `--nldesign-color-text` on white recomputed 12.63, decided the
	 * report disagreed with itself, and spent the difference finding out it
	 * did not. `ContrastVerdictDocument` publishes these two constants, so the
	 * document says which pair it measured instead of leaving it to the name.
	 *
	 * @var array{foreground: string, background: string}
	 */
	public const TEXT_PAIR = [
		'foreground' => '--nldesign-color-primary-text',
		'background' => '--nldesign-color-primary',
	];

	/**
	 * The token pair `uiRatio` compares, foreground first.
	 *
	 * @var array{foreground: string, background: string}
	 */
	public const UI_PAIR = [
		'foreground' => '--nldesign-color-primary',
		'background' => '--nldesign-color-background',
	];

	/**
	 * WCAG AA text-contrast threshold (primary vs primary-text).
	 */
	public const AA_TEXT = 4.5;

	/**
	 * WCAG AA non-text/UI-contrast threshold (primary vs background).
	 */
	public const AA_UI = 3.0;

	/**
	 * WCAG AAA text-contrast threshold (used for high-contrast sets).
	 */
	public const AAA_TEXT = 7.0;

	/**
	 * WCAG AAA non-text/UI-contrast threshold (used for high-contrast sets).
	 */
	public const AAA_UI = 4.5;

	/**
	 * The page a set sits on when it names no background of its own.
	 *
	 * The same `#ffffff` `css/public-bridge.css`,
	 * `scripts/mapping/nlds-to-nextcloud.json` (`page`, and its
	 * `--nldesign-color-background` default) and `ComplianceReportService`
	 * already use, so the four layers cannot disagree about what colour a
	 * primary is measured against.
	 */
	public const PAGE_BACKGROUND = '#ffffff';

	/**
	 * TTL (seconds) for a cached per-set WCAG level — matches
	 * `Capabilities::WCAG_CACHE_TTL` exactly so a set that is both the active
	 * theme and a catalogue entry shares one cache entry rather than two.
	 */
	public const WCAG_CACHE_TTL = 3600;

	/**
	 * Own-vocabulary tokens that stand for the audited `--nldesign-*` names.
	 *
	 * Summer Breeze's stack reads `--summer-*` and never `--nldesign-*`, so
	 * layering its set over `defaults.css` measured the Rijkshuisstijl
	 * defaults (10.20:1) instead of the colours the page paints
	 * (thematiq#1022). A set that declares one of these tokens, and not the
	 * `--nldesign-*` name itself, is measured on its own value.
	 *
	 * @var array<string, string>
	 */
	private const OWN_VOCABULARY_ALIASES = [
		'--summer-color-primary' => '--nldesign-color-primary',
		'--summer-color-primary-text' => '--nldesign-color-primary-text',
		'--summer-color-background-plain' => '--nldesign-color-background',
	];

	/**
	 * The WCAG contrast service (relative-luminance math).
	 *
	 * @var ContrastService
	 */
	private ContrastService $contrast;

	/**
	 * The CSS custom-property parser.
	 *
	 * @var CssParserService
	 */
	private CssParserService $parser;

	/**
	 * The report's lead: the generated-file notice, the title, what is measured and the table head.
	 *
	 * @var array<int, string>
	 */
	private const REPORT_HEADER = [
		'<!-- GENERATED by ShippedTokenSetAuditService::renderReport() — do not edit by hand.',
		'     Regenerate with: composer docs:contrast-report -->',
		'',
		'# Shipped Token-Set Contrast Report',
		'',
		'WCAG 2.1 relative-luminance contrast for every shipped token set whose design',
		'system reads `--nldesign-*` tokens, computed by `ContrastService` over',
		'`css/tokens/{id}.css` layered on `css/systems/nldesign/defaults.css`.',
		'',
		'- **primary/text** = `--nldesign-color-primary` vs `--nldesign-color-primary-text` (AA text threshold 4.5:1)',
		'- **primary/bg** = `--nldesign-color-primary` vs the set background (AA UI threshold 3.0:1)',
		'- The set background is the first of: the set\'s own `--nldesign-color-background`,',
		'  `defaults.css`, the manifest `theming.background_color`, then the white page',
		'  `#ffffff` the public bridge and the converter mapping already assume.',
		'- A `var(--token)` value is followed through the same cascade a browser would read,',
		'  up to four hops.',
		'- `unevaluated` = a pair one of whose colours still is not a colour after that',
		'  resolution; never treated as passing.',
		'',
		'| Token set | primary/text | text ≥ | primary/bg | bg ≥ | Verdict |',
		'|-----------|-------------:|:------:|-----------:|:----:|:-------:|',
	];

	/**
	 * Constructor.
	 *
	 * @param ContrastService $contrast The WCAG contrast service.
	 * @param CssParserService $parser The CSS custom-property parser.
	 * @param RuntimeFileStore|null $store Where uploaded sets are kept.
	 * @param SetFileReader $files Reads a set's file from the release or the store.
	 * @param SettableContrastPairs $settablePairs Measures the selection and highlight pairs a set moves.
	 * @param DenhaagContrastPairs $denhaagPairs Measures the text pairs of the Den Haag components.
	 */
	public function __construct(
		ContrastService $contrast,
		CssParserService $parser,
		private readonly ?RuntimeFileStore $store = null,
		private readonly SetFileReader $files = new SetFileReader(),
		private readonly SettableContrastPairs $settablePairs = new SettableContrastPairs(),
		private readonly DenhaagContrastPairs $denhaagPairs = new DenhaagContrastPairs(),
	) {
		$this->contrast = $contrast;
		$this->parser = $parser;
	}//end __construct()

	/**
	 * Resolve the fixed --nldesign-* colour declarations for a token set.
	 *
	 * Layers css/tokens/{id}.css over css/systems/nldesign/defaults.css (the same
	 * order the runtime uses), measures an own-vocabulary set on its own primary,
	 * label and page colours ({@see self::OWN_VOCABULARY_ALIASES}) and, when the
	 * token CSS omits an explicit background, falls back to the set's
	 * theming.background_color.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The token set id.
	 * @param array<string, mixed> $theming The set's theming block from token-sets.json.
	 *
	 * @return array<string, string> Map of --nldesign-* token name => literal value.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
	 */
	public function resolveDeclarations(string $appPath, string $id, array $theming): array {
		$declarations = $this->parser->parseFile(filePath: $appPath . '/css/systems/nldesign/defaults.css');

		// A set that extends another is measured on its whole chain, root first, the order
		// TokenSetLayers emits the token files in.
		foreach ((new ManifestTokenSetChain())->members(appPath: $appPath, setId: $id) as $member) {
			$tokenCss = $this->files->read(store: $this->store, appPath: $appPath, name: 'css/tokens/' . $member . '.css');
			if ($tokenCss !== null) {
				$declarations = $this->withOwnTokens(declarations: $declarations, tokenCss: $tokenCss);
			}
		}

		// Background is managed by Nextcloud theming for many sets, so it is
		// frequently absent from the token CSS. Fall back to the declared
		// theming.background_color, and then to the white page the rest of the
		// app already assumes: `css/public-bridge.css` paints the document with
		// `var(--nldesign-color-background, #fff)`,
		// `scripts/mapping/nlds-to-nextcloud.json` declares `"page": "#ffffff"`
		// and the same `--nldesign-color-background` default, and
		// ComplianceReportService documents the identical chain.
		//
		// Without that terminus six shipped sets (enschede, hoeksche-waard,
		// losser, nora, purmerend, zaanstad) reported `unevaluated` forever:
		// they declare no background token AND no theming.background_color, so
		// the pair had no second colour at all, and `unevaluated` is never a
		// pass.
		if (isset($declarations['--nldesign-color-background']) === false) {
			$declarations['--nldesign-color-background'] = $this->fallbackBackground(theming: $theming);
		}

		return $this->parser->resolveAll(declarations: $declarations);
	}//end resolveDeclarations()

	/**
	 * The declarations with a set's own tokens layered over them.
	 *
	 * The aliases the set declares are re-keyed to the --nldesign-* name they
	 * stand for; a --nldesign-* name the set declares itself still wins.
	 *
	 * @param array<string, string> $declarations The declarations below the set.
	 * @param string $tokenCss The set's stylesheet.
	 *
	 * @return array<string, string> The layered declarations.
	 */
	private function withOwnTokens(array $declarations, string $tokenCss): array {
		$own = ($this->parser->parseDeclarations(content: $tokenCss) ?? []);
		$present = array_intersect_key(self::OWN_VOCABULARY_ALIASES, $own);
		$aliased = array_combine(
			array_values($present),
			array_map(static fn (string $token): string => $own[$token], array_keys($present))
		);

		return array_merge($declarations, $own, array_diff_key($aliased, $own));
	}//end withOwnTokens()

	/**
	 * The page background of a set that declares none: its theming background, else the white page.
	 *
	 * @param array<string, mixed> $theming The set's theming block.
	 *
	 * @return string The background.
	 */
	private function fallbackBackground(array $theming): string {
		$fallback = ($theming['background_color'] ?? null);
		if (is_string($fallback) === false) {
			return self::PAGE_BACKGROUND;
		}

		return $fallback;
	}//end fallbackBackground()

	/**
	 * Compute the audit verdict for a single token set at the given level.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The token set id.
	 * @param array<string, mixed> $theming The set's theming block.
	 * @param string $level The WCAG threshold profile: 'AA' (default) or 'AAA' (7:1 / 4.5:1).
	 *
	 * The per-set audit result.
	 *
	 * @return array{
	 *     id: string,
	 *     textRatio: float|null,
	 *     uiRatio: float|null,
	 *     textThreshold: float,
	 *     uiThreshold: float,
	 *     verdict: string,
	 *     pairs?: array<int, array<string, mixed>>,
	 *     denhaag?: array<string, array<string, mixed>>
	 * }
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	public function auditSet(string $appPath, string $id, array $theming, string $level = 'AA'): array {
		$declarations = $this->resolveDeclarations(appPath: $appPath, id: $id, theming: $theming);

		return $this->summaryOf(id: $id, measurement: $this->measure(declarations: $declarations, level: $level)) + [
			'pairs' => $this->settablePairs->pairs(declarations: $declarations),
			// Reported, not part of the verdict: the Den Haag pairs judge what a
			// portal draws, and the verdict above stays what the apply dialog
			// and the capabilities document have always meant by it.
			'denhaag' => $this->denhaagPairs->pairs(declarations: $this->portalCascade(appPath: $appPath, id: $id)),
		];
	}//end auditSet()

	/**
	 * The verdict of a single token set and the two ratios it rests on, without the pair lists.
	 *
	 * What auditSet() returns minus `pairs` and `denhaag`, which cost more than
	 * the verdict itself (the Den Haag pairs resolve the whole portal cascade):
	 * for a caller that shows only the ratios and the verdict, such as the
	 * contrast line of the token reference.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The token set id.
	 * @param array<string, mixed> $theming The set's theming block.
	 * @param string $level The WCAG threshold profile: 'AA' (default) or 'AAA'.
	 *
	 * @return array{
	 *     id: string,
	 *     textRatio: float|null,
	 *     uiRatio: float|null,
	 *     textThreshold: float,
	 *     uiThreshold: float,
	 *     verdict: string
	 * }
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	public function auditSummary(string $appPath, string $id, array $theming, string $level = 'AA'): array {
		$declarations = $this->resolveDeclarations(appPath: $appPath, id: $id, theming: $theming);

		return $this->summaryOf(id: $id, measurement: $this->measure(declarations: $declarations, level: $level));
	}//end auditSummary()

	/**
	 * The id, ratios, thresholds and verdict of a measurement.
	 *
	 * @param string $id The token set id.
	 * @param ContrastMeasurement $measurement The measurement.
	 *
	 * @return array{
	 *     id: string,
	 *     textRatio: float|null,
	 *     uiRatio: float|null,
	 *     textThreshold: float,
	 *     uiThreshold: float,
	 *     verdict: string
	 * }
	 */
	private function summaryOf(string $id, ContrastMeasurement $measurement): array {
		return [
			'id' => $id,
			'textRatio' => $measurement->textRatio,
			'uiRatio' => $measurement->uiRatio,
			'textThreshold' => $measurement->textThreshold,
			'uiThreshold' => $measurement->uiThreshold,
			'verdict' => $measurement->verdict(),
		];
	}//end summaryOf()

	/**
	 * A set's primary/text and primary/background ratios, and the thresholds of its level.
	 *
	 * The constants, not literals: the document publishes the same two, so
	 * the pair it names and the pair measured here cannot drift apart.
	 *
	 * @param array<string, string> $declarations The resolved declarations.
	 * @param string $level The WCAG threshold profile: 'AA' or 'AAA' (7:1 / 4.5:1).
	 *
	 * @return ContrastMeasurement The ratios and thresholds.
	 */
	private function measure(array $declarations, string $level): ContrastMeasurement {
		$textThreshold = self::AA_TEXT;
		$uiThreshold = self::AA_UI;
		if ($level === 'AAA') {
			$textThreshold = self::AAA_TEXT;
			$uiThreshold = self::AAA_UI;
		}

		return new ContrastMeasurement(
			textRatio: $this->pairRatio(declarations: $declarations, pair: self::TEXT_PAIR),
			uiRatio: $this->pairRatio(declarations: $declarations, pair: self::UI_PAIR),
			textThreshold: $textThreshold,
			uiThreshold: $uiThreshold
		);
	}//end measure()

	/**
	 * The declarations a portal sees for a set: defaults, the public bridge, the set.
	 *
	 * The bridge is linked before the set, so a set's own value wins over the
	 * bridge, and the bridge's over the defaults.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The token set id.
	 *
	 * @return array<string, string> The merged declarations.
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md
	 */
	public function portalCascade(string $appPath, string $id): array {
		$declarations = array_merge(
			$this->parser->parseFile(filePath: $appPath . '/css/systems/nldesign/defaults.css'),
			$this->parser->parseFile(filePath: $appPath . '/css/public-bridge.css')
		);

		// An unknown set has no file: an empty one parses to no declarations. A set that
		// extends another layers its ancestors' files first.
		foreach ((new ManifestTokenSetChain())->members(appPath: $appPath, setId: $id) as $member) {
			$tokenCss = ($this->files->read(store: $this->store, appPath: $appPath, name: 'css/tokens/' . $member . '.css') ?? '');
			$declarations = array_merge($declarations, ($this->parser->parseDeclarations(content: $tokenCss) ?? []));
		}

		// NOT theming.background_color, which resolveDeclarations() falls back
		// to: that is Nextcloud's login background (vng's is #0277BD), and a
		// portal never paints its page with it. The bridge paints the page from
		// --nldesign-color-background with a white fallback, so that is what
		// a component sits on.
		// NOT resolved through var() here: DenhaagContrastPairs::resolve() does
		// its own chain resolution and the pair tests read the raw reference to
		// prove a set with no own value is judged through the bridge.
		return $declarations + ['--nldesign-color-background' => self::PAGE_BACKGROUND];
	}//end portalCascade()

	/**
	 * Compute and cache the WCAG level for one token set, sharing the exact
	 * cache namespace/key/TTL `Capabilities::computeWcagLevel()` uses for the
	 * active set (`ICache` prefix `thematiq_wcag_level`, key `level-<id>`,
	 * TTL 3600s), so a set that is both the active theme (warmed by
	 * `Capabilities` on every capabilities-document read) and a catalogue
	 * entry (read by the public catalogue endpoint) hits one cache entry
	 * rather than computing the audit twice. `Capabilities.php` itself is
	 * unmodified by this change — its own private `computeWcagLevel()`/
	 * `auditWcagLevel()` pair keeps working exactly as before, resolving the
	 * same cache key this method writes.
	 *
	 * Null for a stock (`none` design system) or custom/unknown set — the
	 * audit has nothing to evaluate and MUST NOT fabricate a conformance
	 * claim, matching `Capabilities`' own null case exactly.
	 *
	 * @param ICache $cache Distributed cache created with prefix `thematiq_wcag_level`.
	 * @param string $appPath The app root path.
	 * @param string $tokenSetId The token set id.
	 * @param array<string, mixed> $tokenSetMeta The set's manifest entry (design_system, theming, contrast_level).
	 *
	 * @return string|null One of `AAA`, `AA`, `fail`, or null.
	 *
	 * @spec openspec/specs/app-token-set-selection/spec.md
	 */
	public function computeCachedWcagLevel(ICache $cache, string $appPath, string $tokenSetId, array $tokenSetMeta): ?string {
		if (empty($tokenSetMeta) === true || ($tokenSetMeta['design_system'] ?? null) === 'none') {
			return null;
		}

		$cacheKey = 'level-' . $tokenSetId;
		$cached = $cache->get(key: $cacheKey);
		if (is_string($cached) === true) {
			return $cached;
		}

		$level = $this->measuredLevel(set: new AuditedTokenSet(appPath: $appPath, id: $tokenSetId, meta: $tokenSetMeta));
		$cache->set(key: $cacheKey, value: $level, ttl: self::WCAG_CACHE_TTL);

		return $level;
	}//end computeCachedWcagLevel()

	/**
	 * The WCAG level a set reaches: AAA only when it declares AAA and passes it, else AA when it passes AA.
	 *
	 * @param AuditedTokenSet $set The set.
	 *
	 * @return string One of `AAA`, `AA`, `fail`.
	 */
	private function measuredLevel(AuditedTokenSet $set): string {
		$passesAa = $this->passes(set: $set, level: 'AA');
		if ($this->requiredLevel(set: $set->meta) === 'AAA' && $this->passes(set: $set, level: 'AAA') === true) {
			return 'AAA';
		}

		if ($passesAa === true) {
			return 'AA';
		}

		return 'fail';
	}//end measuredLevel()

	/**
	 * Whether a set's audit at a level passes.
	 *
	 * @param AuditedTokenSet $set The set.
	 * @param string $level The WCAG level.
	 *
	 * @return bool True for a `pass` verdict.
	 */
	private function passes(AuditedTokenSet $set, string $level): bool {
		return $this->auditSet(appPath: $set->appPath, id: $set->id, theming: $set->theming(), level: $level)['verdict'] === 'pass';
	}//end passes()

	/**
	 * Audit every shipped token set with a non-`none` design system.
	 *
	 * @param string $appPath The app root path.
	 *
	 * One audit result per audited set, ordered deterministically by id.
	 *
	 * @return array<int, array{
	 *     id: string,
	 *     textRatio: float|null,
	 *     uiRatio: float|null,
	 *     textThreshold: float,
	 *     uiThreshold: float,
	 *     verdict: string,
	 *     pairs?: array<int, array<string, mixed>>,
	 *     denhaag?: array<string, array<string, mixed>>
	 * }>
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-reproducible-contrast-report
	 */
	public function auditAll(string $appPath): array {
		$results = [];
		foreach ($this->auditableSets(appPath: $appPath) as $set) {
			$results[] = $this->auditSet(
				appPath: $appPath,
				id: $set['id'],
				theming: ($set['theming'] ?? []),
				level: $this->requiredLevel(set: $set)
			);
		}

		usort($results, static fn (array $a, array $b): int => strcmp($a['id'], $b['id']));

		return $results;
	}//end auditAll()

	/**
	 * Compute the runtime, non-blocking contrast warnings for a shipped set.
	 *
	 * Reuses ContrastService::check() so the shipped-set apply dialog raises the
	 * exact same warning shape as a custom upload. Returns an empty array for a
	 * compliant set.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The token set id.
	 * @param string $designSystem The set's design system id.
	 * @param array<string, mixed> $theming The set's theming block.
	 *
	 * @return array<int, array<string, mixed>> The contrast warnings (empty when compliant).
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-non-compliant-sets-are-surfaced-in-the-apply-dialog
	 */
	public function warningsFor(string $appPath, string $id, string $designSystem, array $theming): array {
		if ($designSystem === 'none') {
			return [];
		}

		$declarations = $this->resolveDeclarations(appPath: $appPath, id: $id, theming: $theming);

		return $this->contrast->check(declarations: $declarations);
	}//end warningsFor()

	/**
	 * Render the deterministic Markdown contrast report for all audited sets.
	 *
	 * @param string $appPath The app root path.
	 *
	 * @return string The report Markdown (trailing newline included).
	 *
	 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-reproducible-contrast-report
	 */
	public function renderReport(string $appPath): string {
		$rows = $this->auditAll(appPath: $appPath);

		$lines = self::REPORT_HEADER;
		foreach ($rows as $row) {
			$lines[] = $this->reportRow(row: $row);
		}

		$lines[] = '';

		return implode("\n", array_merge($lines, $this->denhaagPairs->reportLines(rows: $rows))) . "\n";
	}//end renderReport()

	/**
	 * One set's row of the report table.
	 *
	 * @param array<string, mixed> $row The set's audit result.
	 *
	 * @return string The Markdown row.
	 */
	private function reportRow(array $row): string {
		$cells = new ContrastReportCells();

		return sprintf(
			'| %s | %s | %s | %s | %s | %s |',
			$row['id'],
			$cells->ratio(ratio: $row['textRatio']),
			$cells->threshold(threshold: $row['textThreshold']),
			$cells->ratio(ratio: $row['uiRatio']),
			$cells->threshold(threshold: $row['uiThreshold']),
			$row['verdict']
		);
	}//end reportRow()

	/**
	 * The shipped token sets with a non-`none` design system.
	 *
	 * @param string $appPath The app root path.
	 *
	 * @return array<int, array<string, mixed>> The auditable set metadata entries.
	 */
	private function auditableSets(string $appPath): array {
		$sets = [];
		foreach ((new TokenSetManifestFile())->entries(appPath: $appPath) as $set) {
			if ($this->isAuditable(set: $set) === true) {
				$sets[] = $set;
			}
		}

		return $sets;
	}//end auditableSets()

	/**
	 * Whether a manifest entry is a set with an id and a non-`none` design system.
	 *
	 * @param mixed $set The manifest entry.
	 *
	 * @return bool True for an auditable set.
	 */
	private function isAuditable(mixed $set): bool {
		if (is_array($set) === false || isset($set['id']) === false) {
			return false;
		}

		return ($set['design_system'] ?? 'nldesign') !== 'none';
	}//end isAuditable()

	/**
	 * Whether a set must be held to the AAA threshold (high-contrast sets).
	 *
	 * @param array<string, mixed> $set The set metadata.
	 *
	 * @return string 'AAA' when the set is a high-contrast set, 'AA' otherwise.
	 */
	private function requiredLevel(array $set): string {
		$isHighContrast = (($set['design_system'] ?? '') === 'high-contrast')
			|| (($set['contrast_level'] ?? '') === 'AAA');
		if ($isHighContrast === true) {
			return 'AAA';
		}

		return 'AA';
	}//end requiredLevel()

	/**
	 * Compute the WCAG ratio for one foreground/background token pair.
	 *
	 * @param array<string, string> $declarations The resolved declarations.
	 * @param array{foreground: string, background: string} $pair The foreground and background token names.
	 *
	 * @return float|null The ratio rounded to 2 decimals, or null when unevaluated.
	 */
	private function pairRatio(array $declarations, array $pair): ?float {
		$fgValue = ($declarations[$pair['foreground']] ?? null);
		$bgValue = ($declarations[$pair['background']] ?? null);
		if ($fgValue === null || $bgValue === null) {
			return null;
		}

		return $this->renderedRatio(
			foreground: $fgValue,
			background: $bgValue,
			page: ($declarations['--nldesign-color-background'] ?? null)
		);
	}//end pairRatio()

	/**
	 * The contrast ratio of two colours as it renders, rounded to two decimals.
	 *
	 * A translucent colour is blended over the page first.
	 *
	 * @param string      $foreground The foreground colour.
	 * @param string      $background The background colour.
	 * @param string|null $page       The page colour a translucent colour is blended over.
	 *
	 * @return float|null The ratio, or null when it cannot be measured.
	 */
	private function renderedRatio(string $foreground, string $background, ?string $page): ?float {
		$ratio = $this->contrast->measure(foreground: $foreground, background: $background, page: $page);
		if ($ratio === null) {
			return null;
		}

		return round($ratio, 2);
	}//end renderedRatio()

}//end class
