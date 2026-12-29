<?php

/**
 * Theming audit entry builder.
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
 * @spec openspec/specs/theming-audit/spec.md#requirement-append-only-audit-entries
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;

/**
 * Builds the entry array of one audit log() call, before JSON encoding.
 * Split from ThemingAuditService.
 *
 * @spec openspec/specs/theming-audit/spec.md#requirement-append-only-audit-entries
 */
final class AuditEntryBuilder {

	/**
	 * Context keys that are never copied verbatim into the persisted entry:
	 * they are either consumed to build 'old'/'new' or feed tokenSetVersion.
	 *
	 * @var array<int, string>
	 */
	private const RESERVED_CONTEXT_KEYS = [
		'old',
		'new',
		'oldIsCss',
		'newIsCss',
		'contentHash',
		'tokenSetVersion',
	];

	/**
	 * Constructor.
	 *
	 * @param ITimeFactory $timeFactory The time factory (testable timestamps).
	 * @param IConfig $config The config service (installed_version).
	 */
	public function __construct(
		private readonly ITimeFactory $timeFactory,
		private readonly IConfig $config,
	) {
	}//end __construct()

	/**
	 * Build the entry array for one log() call.
	 *
	 * @param array<string, string> $head The resolved `actor` and the validated `action`.
	 * @param array<string, mixed> $context The caller-supplied context.
	 *
	 * @return array<string, mixed> The entry.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-append-only-audit-entries
	 */
	public function build(array $head, array $context): array {
		$entry = ['ts' => gmdate('Y-m-d\TH:i:s\Z', $this->timeFactory->getTime())] + $head;

		$entry = array_merge($entry, $this->valueSummaries(context: $context), $this->copiedContext(context: $context));

		$entry['tokenSetVersion'] = $this->resolveTokenSetVersion(context: $context);

		return $entry;
	}//end build()

	/**
	 * The summaries of the old and new value, and the changed identities when both are plain arrays.
	 *
	 * @param array<string, mixed> $context The caller-supplied context.
	 *
	 * @return array<string, mixed> The `old`, `new` and, where owed, `changed` keys.
	 */
	private function valueSummaries(array $context): array {
		$oldRaw = ($context['old'] ?? null);
		$newRaw = ($context['new'] ?? null);
		$oldIsCss = (($context['oldIsCss'] ?? false) === true);
		$newIsCss = (($context['newIsCss'] ?? false) === true);

		$summaries = [
			'old' => $this->summarizeValue(value: $oldRaw, isCss: $oldIsCss),
			'new' => $this->summarizeValue(value: $newRaw, isCss: $newIsCss),
		];
		if (is_array($oldRaw) === true && is_array($newRaw) === true && $oldIsCss === false && $newIsCss === false) {
			$summaries['changed'] = (new AuditArrayDiff())->changed(old: $oldRaw, new: $newRaw);
		}

		return $summaries;
	}//end valueSummaries()

	/**
	 * The context keys that are copied into the entry as given.
	 *
	 * @param array<string, mixed> $context The caller-supplied context.
	 *
	 * @return array<string, mixed> The context without the reserved keys.
	 */
	private function copiedContext(array $context): array {
		return array_diff_key($context, array_flip(self::RESERVED_CONTEXT_KEYS));
	}//end copiedContext()

	/**
	 * Resolve `tokenSetVersion`: an explicit context override, else the app's
	 * `installed_version`, with a `contentHash` (custom-* sets) appended.
	 *
	 * @param array<string, mixed> $context The log() context.
	 *
	 * @return string The resolved version string.
	 */
	private function resolveTokenSetVersion(array $context): string {
		$version = $context['tokenSetVersion'] ?? null;
		if (is_string($version) === false || $version === '') {
			$version = (string)$this->config->getAppValue(AppIdentity::APP_ID, 'installed_version', '0.0.0');
		}

		$contentHash = ($context['contentHash'] ?? null);
		if (is_string($contentHash) === true && $contentHash !== '') {
			$version .= '+' . $contentHash;
		}

		return $version;
	}//end resolveTokenSetVersion()

	/**
	 * Summarize a value per the entry's value-summary rules.
	 *
	 * @param mixed $value The raw value.
	 * @param bool $isCss Whether the value is a raw CSS payload to be hashed.
	 *
	 * @return mixed The verbatim scalar, a CSS hash+size map, or an array count map.
	 */
	private function summarizeValue(mixed $value, bool $isCss): mixed {
		if ($isCss === true && is_string($value) === true) {
			return [
				'hash' => 'sha256:' . substr(hash(algo: 'sha256', data: $value), 0, 12),
				'bytes' => strlen($value),
			];
		}

		if (is_array($value) === true) {
			return ['count' => count($value)];
		}

		return $value;
	}//end summarizeValue()
}//end class
