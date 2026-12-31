<?php

/**
 * NL Design Metrics Controller.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Controller
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/prometheus-metrics/spec.md
 * @spec openspec/specs/prometheus-metrics/spec.md
 * @spec openspec/specs/prometheus-metrics/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\TokenSetService;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TextPlainResponse;
use OCP\IConfig;
use OCP\IRequest;
use Psr\Log\LoggerInterface;

/**
 * Controller for exposing Prometheus metrics.
 *
 * @spec openspec/specs/prometheus-metrics/spec.md
 * @spec openspec/specs/prometheus-metrics/spec.md
 * @spec openspec/specs/prometheus-metrics/spec.md
 */
class MetricsController extends Controller {
	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request object.
	 * @param IConfig $config The config service.
	 * @param TokenSetService $tokenSetService The token set service.
	 * @param CustomOverridesService $overridesSvc The custom overrides service.
	 * @param LoggerInterface $logger Logger for error reporting.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly IConfig $config,
		private readonly TokenSetService $tokenSetService,
		private readonly CustomOverridesService $overridesSvc,
		private readonly LoggerInterface $logger,
	) {
		parent::__construct(appName: $appName, request: $request);

	}//end __construct()

	/**
	 * Expose Prometheus metrics.
	 *
	 * Deliberately NOT a #[PublicPage]: the metrics body exposes internal
	 * operational detail (token set name, override/theming-sync counts,
	 * exact PHP/Nextcloud versions) that should not be reachable by
	 * unauthenticated/anonymous requests. Without an explicit auth
	 * attribute the Nextcloud SecurityMiddleware default applies —
	 * admin-only — so a Prometheus scraper must authenticate as an admin
	 * (e.g. via an app password) to reach this endpoint.
	 *
	 * @return TextPlainResponse Plain text response with Prometheus metrics.
	 *
	 * @NoCSRFRequired
	 *
	 * @spec openspec/specs/prometheus-metrics/spec.md
	 * @spec openspec/specs/prometheus-metrics/spec.md
	 */
	public function index(): TextPlainResponse {
		$lines = $this->infoLines();

		// Token sets total.
		$this->collectTokenSetMetrics(lines: $lines);

		// Custom overrides total.
		$this->collectOverrideMetrics(lines: $lines);

		$lines = array_merge($lines, $this->counterLines());

		$response = new TextPlainResponse(implode("\n", $lines) . "\n");
		$response->addHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');

		return $response;
	}//end index()

	/**
	 * The info and up gauges.
	 *
	 * @return list<string> The metric lines.
	 */
	private function infoLines(): array {
		$appVersion = $this->config->getAppValue(AppIdentity::APP_ID, 'installed_version', '0.0.0');
		$ncVersion = $this->config->getSystemValueString('version', '0.0.0');

		return [
			'# HELP nldesign_info Application information',
			'# TYPE nldesign_info gauge',
			'nldesign_info{version="' . $appVersion . '",php_version="' . PHP_VERSION . '",nextcloud_version="' . $ncVersion . '"} 1',
			'# HELP nldesign_up Whether the application is up',
			'# TYPE nldesign_up gauge',
			'nldesign_up 1',
		];
	}//end infoLines()

	/**
	 * The theming syncs and audit entries counters.
	 *
	 * Both are sourced from monotonic IConfig app values (ThemingAuditService::log()
	 * increments the audit one), NOT from counting audit.jsonl lines, so log
	 * rotation can never make a counter decrease.
	 *
	 * @return list<string> The metric lines.
	 */
	private function counterLines(): array {
		$syncsTotal = (int)$this->config->getAppValue(AppIdentity::APP_ID, 'theming_syncs_total', '0');
		$auditTotal = (int)$this->config->getAppValue(AppIdentity::APP_ID, 'audit_entries_total', '0');

		return [
			'# HELP nldesign_theming_syncs_total Total theming sync operations',
			'# TYPE nldesign_theming_syncs_total counter',
			'nldesign_theming_syncs_total ' . $syncsTotal,
			'# HELP nldesign_audit_entries_total Total theming audit entries written',
			'# TYPE nldesign_audit_entries_total counter',
			'nldesign_audit_entries_total ' . $auditTotal,
		];
	}//end counterLines()

	/**
	 * Collect token set metrics.
	 *
	 * @param array $lines Reference to the metrics output lines.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/prometheus-metrics/spec.md
	 */
	private function collectTokenSetMetrics(array &$lines): void {
		try {
			$lines = array_merge($lines, $this->tokenSetTotalLines(count: $this->tokenSetService->countAvailableTokenSets()));

			// Active token set.
			$activeSet = $this->config->getAppValue(AppIdentity::APP_ID, 'token_set', 'rijkshuisstijl');
			$lines[] = '# HELP nldesign_active_token_set Currently active token set';
			$lines[] = '# TYPE nldesign_active_token_set gauge';
			$lines[] = 'nldesign_active_token_set{name="' . $activeSet . '"} 1';
		} catch (\Exception $e) {
			$this->logger->warning('Could not collect token set metrics', ['exception' => $e->getMessage()]);
			$lines = array_merge($lines, $this->tokenSetTotalLines(count: 0));
		}

	}//end collectTokenSetMetrics()

	/**
	 * The metric lines for the number of available token sets.
	 *
	 * @param int $count The number of available token sets.
	 *
	 * @return array<int, string> The HELP, TYPE and sample lines.
	 */
	private function tokenSetTotalLines(int $count): array {
		return [
			'# HELP nldesign_token_sets_total Total number of available token sets',
			'# TYPE nldesign_token_sets_total gauge',
			'nldesign_token_sets_total ' . $count,
		];
	}//end tokenSetTotalLines()

	/**
	 * Collect custom overrides metrics.
	 *
	 * @param array $lines Reference to the metrics output lines.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/prometheus-metrics/spec.md
	 */
	private function collectOverrideMetrics(array &$lines): void {
		try {
			$overrides = $this->overridesSvc->read();
			$overrideCount = count($overrides);

			$lines[] = '# HELP nldesign_custom_overrides_total Total custom CSS overrides';
			$lines[] = '# TYPE nldesign_custom_overrides_total gauge';
			$lines[] = 'nldesign_custom_overrides_total ' . $overrideCount;
		} catch (\Exception $e) {
			$this->logger->warning('Could not collect override metrics', ['exception' => $e->getMessage()]);
			$lines[] = '# HELP nldesign_custom_overrides_total Total custom CSS overrides';
			$lines[] = '# TYPE nldesign_custom_overrides_total gauge';
			$lines[] = 'nldesign_custom_overrides_total 0';
		}

	}//end collectOverrideMetrics()
}//end class
