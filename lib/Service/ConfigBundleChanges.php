<?php

/**
 * What applying a configuration bundle would change on this server.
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
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Compares the configuration as it is with what a validated bundle would
 * write, section by section, so the settings panel can ask before it applies.
 * It only reads: nothing here stores a value or a file.
 *
 * Each change is `{section, added, changed, removed}`; the token set is
 * `{section: 'tokenSet', from: {id, name}, to: {id, name}}`. A section that
 * stays as it is, or that the bundle leaves alone, is not listed.
 *
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */
final class ConfigBundleChanges {

	/**
	 * The `config` toggles, as both the export and the resolved bundle name them.
	 *
	 * @var array<int, string>
	 */
	private const TOGGLES = ['hideSlogan', 'showMenuLabels', 'primaryDrivesComponents', 'upstreamFreshnessEnabled'];

	/**
	 * The fields of a deprecation record an import stores.
	 *
	 * @var array<int, string>
	 */
	private const DEPRECATION_FIELDS = ['severity', 'replacement', 'removalDate', 'message', 'deprecatedAt', 'source', 'state'];

	/**
	 * Constructor.
	 *
	 * @param ConfigBundleTokenSources $tokenSources The token sets, the overrides and the planned switches.
	 */
	public function __construct(
		private readonly ConfigBundleTokenSources $tokenSources,
	) {
	}//end __construct()

	/**
	 * The changes the bundle would make, in the order the panel lists them.
	 *
	 * @param array<string, mixed> $current The configuration as it is ({@see ConfigBundleService::export()}).
	 * @param array<string, mixed> $resolved The validated bundle, as phase 2 would apply it.
	 *
	 * @return array<int, array<string, mixed>> The changes; empty when nothing would change.
	 *
	 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
	 */
	public function list(array $current, array $resolved): array {
		$changes = array_merge(
			$this->configChanges(current: $current, resolved: $resolved),
			$this->tokenChanges(current: $current, resolved: $resolved),
			$this->extraChanges(current: $current, extra: ($resolved['extra'] ?? []))
		);

		return array_values(array_filter($changes));
	}//end list()

	/**
	 * The token set, the toggles, the layout, the apps without the theme and the email footer.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<string, mixed> $resolved The validated bundle.
	 *
	 * @return array<int, array<string, mixed>|null> The changes, null where a section stays.
	 */
	private function configChanges(array $current, array $resolved): array {
		$now = $current['config'];
		$next = $resolved['config'];

		return [
			$this->tokenSetChange(current: $current, resolved: $resolved),
			$this->togglesChange(now: $now, next: $next),
			$this->counted(section: 'layoutOptions', before: $this->currentLayout(options: $now['layoutOptions']), after: $next['layoutOptions']),
			$this->disabledAppsChange(now: $now, next: $next),
			$this->counted(section: 'emailFooter', before: $current['emailFooter'], after: $resolved['emailFooter']),
		];
	}//end configChanges()

	/**
	 * The toggles a bundle sets.
	 *
	 * @param array<string, mixed> $now The configuration as it is.
	 * @param array<string, mixed> $next The configuration the bundle brings.
	 *
	 * @return array<string, mixed>|null The change, null where the section stays.
	 */
	private function togglesChange(array $now, array $next): ?array {
		return $this->counted(
			section: 'toggles',
			before: array_intersect_key($now, array_flip(self::TOGGLES)),
			after: array_intersect_key($next, array_flip(self::TOGGLES))
		);
	}//end togglesChange()

	/**
	 * The apps a bundle leaves without the theme.
	 *
	 * @param array<string, mixed> $now The configuration as it is.
	 * @param array<string, mixed> $next The configuration the bundle brings.
	 *
	 * @return array<string, mixed>|null The change, null where the section stays.
	 */
	private function disabledAppsChange(array $now, array $next): ?array {
		return $this->counted(
			section: 'disabledApps',
			before: array_fill_keys($now['disabledApps'], true),
			after: array_fill_keys($next['disabledApps'], true)
		);
	}//end disabledAppsChange()

	/**
	 * The layout options as the bundle names them.
	 *
	 * @param array<string, mixed> $options The layout options as they are.
	 *
	 * @return array<string, mixed> The values by bundle key.
	 */
	private function currentLayout(array $options): array {
		$layout = [];
		foreach (LayoutOptionValues::BUNDLE_KEYS as $name => $key) {
			$layout[$key] = ($options[$name] ?? '');
		}

		return $layout;
	}//end currentLayout()

	/**
	 * The custom overrides stylesheet the bundle brings.
	 *
	 * @param array<string, mixed> $resolved The validated bundle.
	 *
	 * @return array<string, mixed>|null The change, null where the section stays.
	 */
	private function overridesChange(array $resolved): ?array {
		return $this->counted(
			section: 'customOverridesCss',
			before: $this->currentOverrides(tokenSet: $resolved['config']['tokenSet']),
			after: $this->withDarkValues(tokens: $resolved['customOverrides']['tokens'], dark: $resolved['customOverrides']['dark'])
		);
	}//end overridesChange()

	/**
	 * The own tokens and the deprecations a bundle carries.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<string, mixed>|null $lifecycle The bundle's lifecycle section.
	 *
	 * @return array<int, array<string, mixed>|null> The changes, null where a section stays.
	 */
	private function lifecycleChanges(array $current, ?array $lifecycle): array {
		return [
			$this->countedIfPresent(
				section: 'ownTokens',
				before: $this->withoutTimes(tokens: ($current['ownTokens'] ?? [])),
				after: $this->withoutTimes(tokens: ($lifecycle['ownTokens'] ?? null))
			),
			$this->countedIfPresent(
				section: 'tokenDeprecations',
				before: $this->deprecations(records: ($current['tokenDeprecations'] ?? [])),
				after: $this->deprecations(records: ($lifecycle['tokenDeprecations'] ?? null))
			),
		];
	}//end lifecycleChanges()

	/**
	 * The overrides, the own sets, the planned switches, the own tokens and the deprecations.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<string, mixed> $resolved The validated bundle.
	 *
	 * @return array<int, array<string, mixed>|null> The changes, null where a section stays.
	 */
	private function tokenChanges(array $current, array $resolved): array {
		$lifecycle = ($resolved['lifecycle'] ?? null);

		return [
			$this->overridesChange(resolved: $resolved),
			// An import adds and replaces own sets; it never removes one.
			$this->counted(
				section: 'customTokenSets',
				before: $this->currentSets(sets: $current['customTokenSets']),
				after: $this->bundledSets(sets: $resolved['customTokenSets']),
				removes: false
			),
			$this->switchesChange(current: $current, imported: $resolved['scheduledSwitches']),
			...$this->lifecycleChanges(current: $current, lifecycle: $lifecycle),
		];
	}//end tokenChanges()

	/**
	 * The approved mark, the document footer line, the brands per app and the app menu policy.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<string, mixed> $extra The validated extra sections; null leaves a section alone.
	 *
	 * @return array<int, array<string, mixed>|null> The changes, null where a section stays.
	 */
	private function extraChanges(array $current, array $extra): array {
		return [
			$this->countedIfPresent(section: 'assistantMark', before: ($current['assistantMark'] ?? []), after: ($extra['assistantMark'] ?? null)),
			$this->footerLineChange(current: $current, extra: $extra),
			$this->countedIfPresent(section: 'appBrands', before: $this->currentBrands(current: $current), after: ($extra['appBrands'] ?? null)),
			$this->countedIfPresent(section: 'appMenu', before: $this->currentMenuPolicy(current: $current), after: ($extra['appMenu'] ?? null)),
		];
	}//end extraChanges()

	/**
	 * The change to the document footer line.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<string, mixed> $extra The validated extra sections.
	 *
	 * @return array<string, mixed>|null The change, null where the bundle brings no footer.
	 */
	private function footerLineChange(array $current, array $extra): ?array {
		return $this->countedIfPresent(
			section: 'documentStyle',
			before: ['footerLine' => ($current['documentStyle']['footerLine'] ?? '')],
			after: $this->footerLine(style: ($extra['documentStyle'] ?? null))
		);
	}//end footerLineChange()

	/**
	 * The app menu policy as it is.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 *
	 * @return array<mixed> The policy.
	 */
	private function currentMenuPolicy(array $current): array {
		return (array)($current['appMenu'][AppMenuPolicy::FIELD] ?? []);
	}//end currentMenuPolicy()

	/**
	 * The document footer line a bundle brings.
	 *
	 * @param mixed $style The imported document style.
	 *
	 * @return array<string, mixed>|null The footer section, null where the bundle brings none.
	 */
	private function footerLine(mixed $style): ?array {
		if ($style === null) {
			return null;
		}

		return ['footerLine' => $style];
	}//end footerLine()

	/**
	 * The token set each app brand points at now.
	 *
	 * @param array<string, mixed> $current The current configuration.
	 *
	 * @return array<string, string|null> The token set by app id.
	 */
	private function currentBrands(array $current): array {
		$brands = [];
		foreach ((array)($current['appBrands'] ?? []) as $appId => $brand) {
			$brands[$appId] = ($brand['tokenSet'] ?? null);
		}

		return $brands;
	}//end currentBrands()

	/**
	 * The token set the bundle makes active, when it is another one.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<string, mixed> $resolved The validated bundle.
	 *
	 * @return array<string, mixed>|null The change, or null when the set stays.
	 */
	private function tokenSetChange(array $current, array $resolved): ?array {
		$from = (string)$current['config']['tokenSet'];
		$to = (string)$resolved['config']['tokenSet'];
		if ($from === $to) {
			return null;
		}

		$names = $this->setNames(current: $current, resolved: $resolved);

		return [
			'section' => 'tokenSet',
			'from' => ['id' => $from, 'name' => ($names[$from] ?? $from)],
			'to' => ['id' => $to, 'name' => ($names[$to] ?? $to)],
		];
	}//end tokenSetChange()

	/**
	 * Each set's name: the shipped ones, then the own sets here, then those the bundle carries.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<string, mixed> $resolved The validated bundle.
	 *
	 * @return array<string, string> Set id to name.
	 */
	private function setNames(array $current, array $resolved): array {
		$names = [];
		$shipped = (new IndexedJsonManifest())->read(path: $this->tokenSources->tokenSetService->getAppPath() . '/token-sets.json');
		foreach ($shipped as $id => $entry) {
			$names[(string)$id] = (string)($entry['name'] ?? $id);
		}

		foreach ($current['customTokenSets'] as $set) {
			$names[(string)$set['id']] = (string)($set['name'] ?? $set['id']);
		}

		foreach ($resolved['customTokenSets'] as $set) {
			$names[$set['id']] = $set['entry']['name'];
		}

		return $names;
	}//end setNames()

	/**
	 * The overrides phase 2 would write over, read the way the import reads the bundle's.
	 * Phase 2 writes them once the bundle's set is active, so this is that set's file.
	 *
	 * @param string $tokenSet The set the bundle makes active.
	 *
	 * @return array<string, array<string, string>> Token to its light and own dark value.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - TokenRegistry uses static methods by design
	 */
	private function currentOverrides(string $tokenSet): array {
		$overrides = $this->tokenSources->overridesService;
		$css = $overrides->getRawContent(tokenSet: $tokenSet);
		$parsed = ($this->tokenSources->cssParser->parseOverridesFile(css: $css) ?? []);
		$tokens = array_filter(
			$parsed,
			static fn (string $name): bool => TokenRegistry::isEditable(tokenName: $name),
			ARRAY_FILTER_USE_KEY
		);

		return $this->withDarkValues(tokens: $tokens, dark: $overrides->ownDarkValues(css: $css));
	}//end currentOverrides()

	/**
	 * Each token's light value and own dark value together, so a token counts once
	 * whichever of the two changes.
	 *
	 * @param array<string, string> $tokens Token to light value.
	 * @param array<string, string> $dark Token to the administrator's own dark value.
	 *
	 * @return array<string, array<string, string>> Token to `{light?, dark?}`.
	 */
	private function withDarkValues(array $tokens, array $dark): array {
		$values = [];
		foreach ($tokens as $name => $value) {
			$values[$name]['light'] = $value;
		}

		foreach ($dark as $name => $value) {
			$values[$name]['dark'] = $value;
		}

		return $values;
	}//end withDarkValues()

	/**
	 * The planned switches as they would be stored, against the stored ones.
	 *
	 * @param array<string, mixed> $current The configuration as it is.
	 * @param array<int, array<string, mixed>>|null $imported The validated entries, or null to leave them alone.
	 *
	 * @return array<string, mixed>|null The change, or null when they stay.
	 */
	private function switchesChange(array $current, ?array $imported): ?array {
		if ($imported === null) {
			return null;
		}

		$store = $this->tokenSources->scheduledSwitches;

		return $this->counted(
			section: 'scheduledSwitches',
			before: $this->switchesById(entries: $current['config']['scheduledSwitches']),
			after: $this->switchesById(entries: $store->mergeImported(imported: $imported, now: time()))
		);
	}//end switchesChange()

	/**
	 * Planned switches by id, with their portable fields only.
	 *
	 * @param array<int, array<string, mixed>> $entries The entries.
	 *
	 * @return array<string, array<string, mixed>> Id to entry.
	 */
	private function switchesById(array $entries): array {
		$byId = [];
		foreach ($entries as $index => $entry) {
			$portable = [];
			foreach (ScheduledSwitchStore::PORTABLE_FIELDS as $field) {
				$portable[$field] = ($entry[$field] ?? null);
			}

			$byId[(string)($entry['id'] ?? $index)] = $portable;
		}

		return $byId;
	}//end switchesById()

	/**
	 * The own sets here by id: the whole manifest entry and the declarations.
	 *
	 * @param array<int, array<string, mixed>> $sets The exported own sets.
	 *
	 * @return array<string, array<string, mixed>> Id to set.
	 */
	private function currentSets(array $sets): array {
		$byId = [];
		foreach ($sets as $set) {
			$byId[(string)$set['id']] = [
				// The whole manifest entry: an import replaces it, theming and design system included.
				'entry' => array_diff_key($set, ['id' => 0, 'css' => 0]),
				'tokens' => $this->tokenSources->cssParser->parseRootBlock(css: (string)($set['css'] ?? '')),
			];
		}

		return $byId;
	}//end currentSets()

	/**
	 * The bundle's own sets by id, in the same shape as {@see currentSets()}.
	 *
	 * @param array<int, array<string, mixed>> $sets The validated own sets.
	 *
	 * @return array<string, array<string, mixed>> Id to set.
	 */
	private function bundledSets(array $sets): array {
		$byId = [];
		foreach ($sets as $set) {
			$byId[$set['id']] = [
				'entry' => $set['entry'],
				'tokens' => $this->tokenSources->cssParser->parseRootBlock(css: (string)$set['css']),
			];
		}

		return $byId;
	}//end bundledSets()

	/**
	 * Own tokens without the times they were made and changed, which do not change the look.
	 *
	 * @param array<string, mixed>|null $tokens Name to token, or null when absent.
	 *
	 * @return array<string, mixed>|null The tokens, or null when absent.
	 */
	private function withoutTimes(?array $tokens): ?array {
		if ($tokens === null) {
			return null;
		}

		return array_map(
			static fn ($token): array => array_diff_key((array)$token, ['createdAt' => 0, 'updatedAt' => 0]),
			$tokens
		);
	}//end withoutTimes()

	/**
	 * Deprecation records with the fields an import stores, a missing state read as active.
	 *
	 * @param array<string, mixed>|null $records Token to record, or null when absent.
	 *
	 * @return array<string, mixed>|null The records, or null when absent.
	 */
	private function deprecations(?array $records): ?array {
		if ($records === null) {
			return null;
		}

		return array_map(
			static fn ($record): array => array_intersect_key((array)$record, array_flip(self::DEPRECATION_FIELDS)) + ['state' => 'active'],
			$records
		);
	}//end deprecations()

	/**
	 * Count a section's changes when the bundle carries it; an absent section is left alone.
	 *
	 * @param string $section The section.
	 * @param array<array-key, mixed> $before The values as they are.
	 * @param array<array-key, mixed>|null $after The values the bundle writes, or null when absent.
	 *
	 * @return array<string, mixed>|null The change, or null when nothing changes.
	 */
	private function countedIfPresent(string $section, array $before, ?array $after): ?array {
		if ($after === null) {
			return null;
		}

		return $this->counted(section: $section, before: $before, after: $after);
	}//end countedIfPresent()

	/**
	 * Count the keys a section adds, changes and removes.
	 *
	 * @param string $section The section.
	 * @param array<array-key, mixed> $before The values as they are.
	 * @param array<array-key, mixed> $after The values the bundle writes.
	 * @param bool $removes Whether a key missing from the bundle is removed.
	 *
	 * @return array<string, mixed>|null The change, or null when nothing changes.
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - Own sets are the one section an import never removes from.
	 */
	private function counted(string $section, array $before, array $after, bool $removes = true): array|null {
		$added = count(array_diff_key($after, $before));
		$removed = 0;
		if ($removes === true) {
			$removed = count(array_diff_key($before, $after));
		}

		$changed = $this->changedCount(before: $before, after: $after);
		if (($added + $changed + $removed) === 0) {
			return null;
		}

		return ['section' => $section, 'added' => $added, 'changed' => $changed, 'removed' => $removed];
	}//end counted()

	/**
	 * Count the keys present on both sides whose value differs.
	 *
	 * @param array<array-key, mixed> $before The values as they are.
	 * @param array<array-key, mixed> $after The values the bundle writes.
	 *
	 * @return int The number of changed keys.
	 */
	private function changedCount(array $before, array $after): int {
		$changed = 0;
		foreach (array_intersect_key($after, $before) as $key => $value) {
			if ($this->canonical(value: $value) !== $this->canonical(value: $before[$key])) {
				$changed++;
			}
		}

		return $changed;
	}//end changedCount()

	/**
	 * A value as a string that does not depend on key order.
	 *
	 * @param mixed $value The value.
	 *
	 * @return string The value, JSON-encoded with its keys sorted.
	 */
	private function canonical(mixed $value): string {
		if (is_object($value) === true) {
			$value = get_object_vars($value);
		}

		if (is_array($value) === true) {
			ksort($value);
			$value = array_map(fn ($item): string => $this->canonical(value: $item), $value);
		}

		return (string)json_encode($value, JSON_UNESCAPED_SLASHES);
	}//end canonical()
}//end class
