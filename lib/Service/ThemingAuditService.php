<?php

/**
 * NL Design Theming Audit Service.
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
 * @spec openspec/specs/theming-audit/spec.md#requirement-jsonl-appdata-storage-with-capped-rotation
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\Files\AppData\IAppDataFactory;
use OCP\IConfig;
use OCP\IUserSession;
use Psr\Log\LoggerInterface;

/**
 * Append-only theming audit trail (ADR: JSONL in appdata, not IConfig, not a
 * DB table — see the change proposal for the full storage rationale).
 *
 * `log()` is the ONLY write path. Every entry is one JSON line appended to the
 * app's appdata `audit/audit.jsonl`; once the file exceeds 1 MB it is rotated
 * to `audit/audit.jsonl.1` (replacing any previous generation) and a fresh
 * file is started, so total storage never exceeds ~2 MB. A monotonic IConfig
 * counter (`audit_entries_total`) is incremented on every successful append —
 * it feeds `nldesign_audit_entries_total` in MetricsController and is
 * immune to rotation (unlike counting lines in the file).
 *
 * Write failures are caught, logged as a warning, and never propagate: the
 * audit trail is evidence, not an enforcement gate, so a broken appdata mount
 * must never break the theming operation being audited.
 *
 * token-sets.json (verified against the shipped manifest) is a flat array of
 * set definitions with no top-level or per-set `version` field today, so
 * `tokenSetVersion` resolves to the app's `installed_version` app value for
 * every current call site. The manifest-version branch described in the spec
 * is intentionally not implemented by reading the file here (that would need
 * an additional IAppManager dependency outside this service's fixed
 * constructor list); if token-sets.json ever gains a version field, a caller
 * that already resolves it (e.g. TokenSetService) can pass it through
 * `$context['tokenSetVersion']`, which takes precedence over the app-value
 * fallback.
 *
 * @spec openspec/specs/theming-audit/spec.md#requirement-append-only-audit-entries
 * @spec openspec/specs/theming-audit/spec.md#requirement-jsonl-appdata-storage-with-capped-rotation
 */
class ThemingAuditService implements ThemingAuditServiceInterface {

	/**
	 * The IConfig app value key for the monotonic entry counter.
	 *
	 * @var string
	 */
	private const COUNTER_KEY = 'audit_entries_total';

	/**
	 * The closed action vocabulary. Extending it requires a spec change.
	 *
	 * `group_theming_changed` added by `openspec/specs/per-group-theming/spec.md`
	 * (the group→token-set mapping save).
	 *
	 * `scheduled_switch_applied` added by change `apply-scheduled-theme-switch`
	 * (a planned switch applied or failed by the background job; its entries
	 * pass `actor: system` in the context, because cron runs in CLI).
	 *
	 * `restricted_set_confirmed` and `restricted_set_confirmation_withdrawn`
	 * added by change `token-set-licence-gate` (an administrator states that
	 * this organisation may use a restricted token set, or takes that back).
	 *
	 * `setup_completed` and `setup_skipped` added by change `first-time-setup`
	 * (an administrator applied the first-time setup, or skipped it).
	 *
	 * `custom_css_written`, `custom_css_rejected` (custom-css-freeform) and
	 * `theming_sync_reset` (the Nextcloud theme reset) were logged before they
	 * were listed here, so their entries were dropped (#2576).
	 *
	 * Public so ThemingAuditVocabularyTest can check every call site against it.
	 *
	 * @var array<int, string>
	 */
	public const VOCABULARY = [
		'token_set_changed',
		'toggle_changed',
		'overrides_written',
		'overrides_imported',
		'app_exclusions_changed',
		'custom_set_uploaded',
		'custom_set_deleted',
		'theming_sync_applied',
		'theming_sync_reset',
		'config_imported',
		'preview_published',
		'group_theming_changed',
		'version_restored',
		'scheduled_switch_applied',
		'custom_source_updated',
		'own_token_changed',
		'token_deprecation_changed',
		'restricted_set_confirmed',
		'restricted_set_confirmation_withdrawn',
		'setup_completed',
		'setup_skipped',
		'custom_css_written',
		'custom_css_rejected',
	];

	/**
	 * Actions that record a refused write: nothing changed, so no version is
	 * kept. A version would only push a real one out of the cap and offer a
	 * restore that changes nothing.
	 *
	 * @var array<int, string>
	 */
	private const NO_VERSION = ['custom_css_rejected'];

	/**
	 * Builds the entry of one log() call.
	 *
	 * @var AuditEntryBuilder
	 */
	private AuditEntryBuilder $entries;

	/**
	 * The audit file pair in appdata.
	 *
	 * @var AuditLogStore
	 */
	private AuditLogStore $store;

	/**
	 * Constructor.
	 *
	 * @param IAppDataFactory $appDataFactory The appdata factory (folder `audit`, file `audit.jsonl`).
	 * @param IConfig $config The config service (counter + installed_version).
	 * @param IUserSession $userSession The user session (actor resolution).
	 * @param ITimeFactory $timeFactory The time factory (testable timestamps).
	 * @param LoggerInterface $logger Logger for warnings on unknown actions / write failures.
	 * @param ThemeVersionService $versionService Keeps the configuration after each change (theme-versions spec).
	 */
	public function __construct(
		IAppDataFactory $appDataFactory,
		private readonly IConfig $config,
		private readonly IUserSession $userSession,
		ITimeFactory $timeFactory,
		private readonly LoggerInterface $logger,
		private readonly ThemeVersionService $versionService,
	) {
		$this->entries = new AuditEntryBuilder(timeFactory: $timeFactory, config: $config);
		$this->store = new AuditLogStore(appDataFactory: $appDataFactory);
	}//end __construct()

	/**
	 * Append one audit entry.
	 *
	 * Builds `{ts, actor, action, old, new, tokenSetVersion}` plus any extra
	 * scalar context keys (e.g. `key` for toggle_changed, `id`/`name` for
	 * custom set operations) copied through verbatim. Unknown actions are
	 * refused (warning logged, nothing written, counter untouched). Every
	 * filesystem/appdata Throwable is caught, logged as a warning, and
	 * swallowed — the caller's operation MUST succeed regardless.
	 *
	 * Context contract:
	 * - `old` / `new` (mixed, optional): scalars are stored verbatim; arrays
	 *   (exclusion lists, override maps) are summarized as an entry count
	 *   plus a top-level `changed` list of identities that differ between
	 *   old and new.
	 * - `oldIsCss` / `newIsCss` (bool, optional): when true, the matching
	 *   `old`/`new` value is treated as a raw CSS payload and summarized as
	 *   `{hash: "sha256:<12 hex>", bytes: <int>}` — the CSS text itself is
	 *   never persisted.
	 * - `contentHash` (string, optional): a precomputed `sha256:<12 hex>`
	 *   hash appended to `tokenSetVersion` for custom-* set entries.
	 * - `tokenSetVersion` (string, optional): overrides the resolved
	 *   version (see class docblock for why the service does not read
	 *   token-sets.json itself).
	 * - any other key is copied into the entry verbatim (small scalars only
	 *   — never CSS bodies). `actor` is one of them: it overrides the resolved
	 *   actor, which the scheduled switch job uses to record `system`.
	 *
	 * @param string $action One of the closed vocabulary actions.
	 * @param array<string, mixed> $context The entry context (see above).
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-append-only-audit-entries
	 * @spec openspec/specs/theme-versions/spec.md
	 */
	public function log(string $action, array $context = []): void {
		if (in_array($action, self::VOCABULARY, true) === false) {
			$this->logger->warning(
				'nldesign audit: rejected unknown action "{action}" — entry dropped',
				['action' => $action]
			);
			return;
		}

		$head  = ['actor' => $this->resolveActor(), 'action' => $action];
		$entry = $this->withVersion(entry: $this->entries->build(head: $head, context: $context), action: $action);
		$this->persist(entry: $entry, action: $action);
	}//end log()

	/**
	 * Keep the configuration this change produced, so the entry can be
	 * restored later. A capture that fails leaves the entry without a
	 * versionId and never blocks it (openspec/specs/theme-versions/spec.md).
	 * A versionId the context carried is never kept, and a refused write
	 * (NO_VERSION) keeps no version.
	 *
	 * @param array<string, mixed> $entry The built entry.
	 * @param string $action The audited action.
	 *
	 * @return array<string, mixed> The entry, with the versionId of the kept version when there is one.
	 */
	private function withVersion(array $entry, string $action): array {
		unset($entry['versionId']);
		if (in_array($action, self::NO_VERSION, true) === true) {
			return $entry;
		}

		$versionId = $this->keptVersion(action: $action, actor: (string)$entry['actor']);
		if ($versionId !== null) {
			$entry['versionId'] = $versionId;
		}

		return $entry;
	}//end withVersion()

	/**
	 * Keep a version for the action; a failure is logged and leaves the entry without one.
	 *
	 * @param string $action The audited action.
	 * @param string $actor Who did it.
	 *
	 * @return string|null The version id, or null when none was kept.
	 */
	private function keptVersion(string $action, string $actor): ?string {
		try {
			return $this->versionService->capture(auditAction: $action, actor: $actor);
		} catch (\Throwable $e) {
			$this->logger->warning(
				'nldesign audit: no version was kept for action "{action}": {message}',
				['action' => $action, 'message' => $e->getMessage()]
			);
			return null;
		}
	}//end keptVersion()

	/**
	 * Append the entry as one JSON line and count it; a failure is logged, never thrown.
	 *
	 * @param array<string, mixed> $entry The entry.
	 * @param string $action The audited action, for the warnings.
	 *
	 * @return void
	 */
	private function persist(array $entry, string $action): void {
		$line = json_encode($entry, JSON_UNESCAPED_SLASHES);
		if ($line === false) {
			$this->logger->warning('nldesign audit: could not encode entry for action "{action}"', ['action' => $action]);
			return;
		}

		try {
			$this->appendAndCount(line: $line);
		} catch (\Throwable $e) {
			$this->logger->warning(
				'nldesign audit: failed to persist entry for action "{action}": {message}',
				['action' => $action, 'message' => $e->getMessage()]
			);
		}
	}//end persist()

	/**
	 * Append one line to the log, then count it.
	 *
	 * @param string $line The JSON line.
	 *
	 * @return void
	 */
	private function appendAndCount(string $line): void {
		$this->store->append(line: $line);

		$total = ((int)$this->config->getAppValue(AppIdentity::APP_ID, self::COUNTER_KEY, '0') + 1);
		$this->config->setAppValue(AppIdentity::APP_ID, self::COUNTER_KEY, (string)$total);
	}//end appendAndCount()

	/**
	 * Read the most recent entries, newest first.
	 *
	 * Spans the rotated generation and the current file when needed. Read
	 * failures are logged and degrade to an empty array rather than
	 * propagating — the admin panel should show "no entries" rather than 500.
	 *
	 * @param int $limit Maximum number of entries to return (0 returns none).
	 *
	 * @return array<int, array<string, mixed>> The parsed entries, newest first.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-jsonl-appdata-storage-with-capped-rotation
	 */
	public function getRecent(int $limit): array {
		$capped = max(0, $limit);
		$chronological = $this->chronological();

		// Oldest-first overall, reversed for the newest-first contract.
		return array_slice(array_reverse($chronological), 0, $capped);
	}//end getRecent()

	/**
	 * Every entry, oldest first: the rotated generation precedes the current file.
	 *
	 * @return array<int, array<string, mixed>> The entries; none when the files cannot be read.
	 */
	private function chronological(): array {
		try {
			[$rotatedRaw, $currentRaw] = $this->store->read();

			return array_merge($this->parseLines(raw: $rotatedRaw), $this->parseLines(raw: $currentRaw));
		} catch (\Throwable $e) {
			$this->logger->warning('nldesign audit: failed to read entries: {message}', ['message' => $e->getMessage()]);
			return [];
		}
	}//end chronological()

	/**
	 * Export the full retained log as raw JSONL, oldest first.
	 *
	 * The rotated generation (if any) precedes the current file — exactly
	 * the byte layout an admin downloads via AuditController::export().
	 * Read failures degrade to an empty string rather than propagating.
	 *
	 * @return string The concatenated JSONL content (may be empty).
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-jsonl-appdata-storage-with-capped-rotation
	 */
	public function exportAll(): string {
		try {
			return implode('', $this->store->read());
		} catch (\Throwable $e) {
			$this->logger->warning('nldesign audit: failed to export entries: {message}', ['message' => $e->getMessage()]);
			return '';
		}
	}//end exportAll()

	/**
	 * Resolve the acting identity: session uid, else `cli` for occ/CLI
	 * contexts, else `system`.
	 *
	 * @return string The resolved actor.
	 */
	private function resolveActor(): string {
		$user = $this->userSession->getUser();
		if ($user !== null) {
			return $user->getUID();
		}

		if ($this->isRunningInCli() === true) {
			return 'cli';
		}

		return 'system';
	}//end resolveActor()

	/**
	 * Whether the current request runs in a CLI/occ context.
	 *
	 * Extracted to its own (overridable) method so unit tests can exercise
	 * the `system` fallback branch, which PHP_SAPI itself cannot express
	 * inside a PHPUnit process (always `cli`).
	 *
	 * @return bool True when running under PHP's CLI SAPI.
	 */
	protected function isRunningInCli(): bool {
		return PHP_SAPI === 'cli';
	}//end isRunningInCli()

	/**
	 * Parse a raw JSONL blob into an ordered list of entry arrays, skipping
	 * any malformed line rather than failing the whole read.
	 *
	 * @param string $raw The raw file content.
	 *
	 * @return array<int, array<string, mixed>> The parsed entries, file order.
	 */
	private function parseLines(string $raw): array {
		$entries = [];
		foreach (explode("\n", $raw) as $line) {
			if (trim($line) === '') {
				continue;
			}

			$decoded = json_decode($line, true);
			if (is_array($decoded) === true) {
				$entries[] = $decoded;
			}
		}

		return $entries;
	}//end parseLines()
}//end class
