<?php

/**
 * Thematiq Theme Version Restore Service.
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
 * @spec openspec/specs/theme-versions/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\ThemeVersionRestoreServiceInterface;

/**
 * Previews and restores a kept version.
 *
 * Both go through ConfigBundleService::import(), a dry run first, so every
 * validator that guards an upload guards a restore and a version that no
 * longer validates is refused whole. A restore is audited as
 * `version_restored`, which keeps a new version itself, so it can be undone.
 * Its own class, because the audit service keeps versions and a restore
 * writes an audit entry.
 *
 * @spec openspec/specs/theme-versions/spec.md
 */
class ThemeVersionRestoreService implements ThemeVersionRestoreServiceInterface {

	/**
	 * The scalar config keys a preview compares.
	 */
	private const CONFIG_FIELDS = [
		'tokenSet',
		'hideSlogan',
		'showMenuLabels',
		'primaryDrivesComponents',
		'upstreamFreshnessEnabled',
	];

	/**
	 * Constructor.
	 *
	 * @param ThemeVersionService $versions The kept versions.
	 * @param ConfigBundleService $bundles The bundle export and import.
	 * @param ThemingAuditService $audit The audit log.
	 * @param FontService $fonts The uploaded fonts.
	 */
	public function __construct(
		private readonly ThemeVersionService $versions,
		private readonly ConfigBundleService $bundles,
		private readonly ThemingAuditService $audit,
		private readonly FontService $fonts,
	) {
	}//end __construct()

	/**
	 * Show what restoring a version will change, writing nothing.
	 *
	 * @param string $id The version id.
	 *
	 * @return array<string, mixed>|null The dry run and the changes, or null for an unknown id.
	 *
	 * @spec openspec/specs/theme-versions/spec.md
	 */
	public function preview(string $id): ?array {
		$version = $this->versions->get(id: $id);
		if ($version === null) {
			return null;
		}

		return ['id' => $id] + $this->comparison(target: $version['bundle']);
	}//end preview()

	/**
	 * What restoring the bundle would do: a dry-run import and its changes against the current configuration.
	 *
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array<string, mixed> Valid, errors, changes, custom token sets and missing fonts.
	 */
	private function comparison(array $target): array {
		$current = $this->bundles->export();
		$dryRun = $this->bundles->import(bundle: $target, dryRun: true);

		return [
			'valid' => ($dryRun['valid'] === true),
			'errors' => ($dryRun['errors'] ?? []),
			'changes' => $this->configChanges(current: $current, target: $target),
			'customTokenSets' => $this->customSetChanges(current: $current, target: $target),
			'missingFonts' => $this->missingFonts(target: $target),
		];
	}//end comparison()

	/**
	 * Restore a version: dry run, then import, then audit.
	 *
	 * @param string $id The version id.
	 * @param string|null $actor The actor to record instead of the session user, such as `cli`.
	 *
	 * @return array<string, mixed>|null The preview plus `applied`, or null for an unknown id.
	 *
	 * @spec openspec/specs/theme-versions/spec.md
	 */
	public function restore(string $id, string|null $actor = null): array|null {
		$preview = $this->preview(id: $id);
		if ($preview === null) {
			return null;
		}

		if ($preview['valid'] === false) {
			return array_merge($preview, ['applied' => false]);
		}

		$errors = $this->importAndRecord(id: $id, actor: $actor);
		if ($errors !== null) {
			return array_merge($preview, ['applied' => false, 'errors' => $errors]);
		}

		return array_merge($preview, ['applied' => true]);
	}//end restore()

	/**
	 * Import a version's bundle and, when it applied, log the restore from the
	 * version that was the latest before it.
	 *
	 * @param string      $id    The version to restore.
	 * @param string|null $actor The user who restored it, if known.
	 *
	 * @return array<mixed>|null The import errors, or null when the bundle applied.
	 */
	private function importAndRecord(string $id, ?string $actor): ?array {
		$latest = $this->versions->list();
		$before = ($latest[0]['id'] ?? null);

		$result = $this->bundles->import(bundle: $this->versions->get(id: $id)['bundle']);
		if (($result['applied'] ?? false) !== true) {
			return ($result['errors'] ?? []);
		}

		$this->audit->log(action: 'version_restored', context: self::restoredContext(change: ['old' => $before, 'new' => $id], actor: $actor));
		return null;
	}//end importAndRecord()

	/**
	 * The audit context of a restore: the version before and after, and the actor when one is named.
	 *
	 * @param array{old: string|null, new: string} $change The version ids.
	 * @param string|null $actor The actor to record instead of the session user, or null.
	 *
	 * @return array<string, string|null> The context.
	 */
	private static function restoredContext(array $change, ?string $actor): array {
		if ($actor !== null) {
			$change['actor'] = $actor;
		}

		return $change;
	}//end restoredContext()

	/**
	 * The scalar and list config fields that differ.
	 *
	 * @param array<string, mixed> $current The current bundle.
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array<int, array{field: string, from: mixed, to: mixed}> The changes.
	 */
	private function configChanges(array $current, array $target): array {
		$others = [
			$this->disabledAppsChange(current: $current, target: $target),
			$this->overridesChange(current: $current, target: $target),
			$this->scheduledSwitchesChange(current: $current, target: $target),
			$this->emailFooterChange(current: $current, target: $target),
		];

		return array_merge(
			$this->fieldChanges(current: $current, target: $target),
			array_values(array_filter($others, static fn (?array $change): bool => $change !== null))
		);
	}//end configChanges()

	/**
	 * The scalar config fields that differ, in field order.
	 *
	 * @param array<string, mixed> $current The current bundle.
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array<int, array{field: string, from: mixed, to: mixed}> The changes.
	 */
	private function fieldChanges(array $current, array $target): array {
		$changes = [];
		foreach (self::CONFIG_FIELDS as $field) {
			$from = ($current['config'][$field] ?? null);
			$to = ($target['config'][$field] ?? null);
			if ($from !== $to) {
				$changes[] = ['field' => $field, 'from' => $from, 'to' => $to];
			}
		}

		return $changes;
	}//end fieldChanges()

	/**
	 * The change of the app exclusion list, if it differs.
	 *
	 * @param array<string, mixed> $current The current bundle.
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array{field: string, from: mixed, to: mixed}|null The change.
	 */
	private function disabledAppsChange(array $current, array $target): ?array {
		$fromApps = ($current['config']['disabledApps'] ?? []);
		$toApps = ($target['config']['disabledApps'] ?? []);
		if ($fromApps === $toApps) {
			return null;
		}

		return ['field' => 'disabledApps', 'from' => $fromApps, 'to' => $toApps];
	}//end disabledAppsChange()

	/**
	 * The change of the overrides stylesheet, named but not shown, if it differs.
	 *
	 * @param array<string, mixed> $current The current bundle.
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array{field: string, from: string, to: string}|null The change.
	 */
	private function overridesChange(array $current, array $target): ?array {
		if (($current['customOverridesCss'] ?? '') === ($target['customOverridesCss'] ?? '')) {
			return null;
		}

		return ['field' => 'customOverridesCss', 'from' => 'current', 'to' => 'version'];
	}//end overridesChange()

	/**
	 * The change of the planned switches, named as a count. A version 1
	 * bundle has none and leaves them alone on import (config-portability).
	 *
	 * @param array<string, mixed> $current The current bundle.
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array{field: string, from: int, to: int}|null The change.
	 */
	private function scheduledSwitchesChange(array $current, array $target): ?array {
		if (array_key_exists('scheduledSwitches', ($target['config'] ?? [])) === false
			|| ($current['config']['scheduledSwitches'] ?? []) === $target['config']['scheduledSwitches']
		) {
			return null;
		}

		return [
			'field' => 'scheduledSwitches',
			'from' => count(($current['config']['scheduledSwitches'] ?? [])),
			'to' => count((array)$target['config']['scheduledSwitches']),
		];
	}//end scheduledSwitchesChange()

	/**
	 * The change of the email footer, if it differs.
	 *
	 * @param array<string, mixed> $current The current bundle.
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array{field: string, from: mixed, to: mixed}|null The change.
	 */
	private function emailFooterChange(array $current, array $target): ?array {
		if (($current['emailFooter'] ?? []) === ($target['emailFooter'] ?? [])) {
			return null;
		}

		return ['field' => 'emailFooter', 'from' => ($current['emailFooter'] ?? []), 'to' => ($target['emailFooter'] ?? [])];
	}//end emailFooterChange()

	/**
	 * The custom token sets a restore adds and removes.
	 *
	 * @param array<string, mixed> $current The current bundle.
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array{add: array<int, string>, remove: array<int, string>} The set ids.
	 */
	private function customSetChanges(array $current, array $target): array {
		$from = array_column(($current['customTokenSets'] ?? []), 'id');
		$to = array_column(($target['customTokenSets'] ?? []), 'id');

		return [
			'add' => array_values(array_diff($to, $from)),
			'remove' => array_values(array_diff($from, $to)),
		];
	}//end customSetChanges()

	/**
	 * The fonts a version names that are no longer uploaded. Their role
	 * stays on the default font after the restore.
	 *
	 * @param array<string, mixed> $target The version's bundle.
	 *
	 * @return array<int, array{id: string, name: string, role: string}> The missing fonts.
	 */
	private function missingFonts(array $target): array {
		$missing = [];
		foreach (($target['customFonts']['manifest'] ?? []) as $id => $entry) {
			if ($this->fonts->getEntry(id: (string)$id) === null) {
				$missing[] = [
					'id' => (string)$id,
					'name' => (string)($entry['name'] ?? $id),
					'role' => (string)($entry['role'] ?? 'body'),
				];
			}
		}

		return $missing;
	}//end missingFonts()
}//end class
