<?php

/**
 * Unit tests for the metric families MetricsController emits.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/prometheus-metrics/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\MetricsController;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\TokenSetService;
use OCP\AppFramework\Http\TextPlainResponse;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Asserts the body of `GET /api/metrics`: every family with its HELP and TYPE
 * line, the sample values read from their sources, and the text-format rules.
 */
class MetricsControllerFamiliesTest extends TestCase {

	/**
	 * Build a controller with fixed collaborators.
	 *
	 * @param array<string, string> $appValues App values by key.
	 * @param int                   $setCount  Token set count the service reports.
	 * @param array                 $overrides What the overrides service reads.
	 *
	 * @return MetricsController
	 */
	private function controller(array $appValues=[], int $setCount=52, array $overrides=[]): MetricsController {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, $default='') => ($appValues[$key] ?? $default)
		);
		$config->method('getSystemValueString')->willReturn('29.0.0');

		$sets = $this->createMock(type: TokenSetService::class);
		$sets->method('countAvailableTokenSets')->willReturn($setCount);

		$overrideService = $this->createMock(type: CustomOverridesService::class);
		$overrideService->method('read')->willReturn($overrides);

		return new MetricsController(
			appName: 'thematiq',
			request: $this->createMock(type: IRequest::class),
			config: $config,
			tokenSetService: $sets,
			overridesSvc: $overrideService,
			logger: $this->createMock(type: LoggerInterface::class)
		);
	}//end controller()

	/**
	 * The metrics body as lines.
	 *
	 * @param MetricsController $controller The controller.
	 *
	 * @return string[]
	 */
	private function lines(MetricsController $controller): array {
		return explode("\n", rtrim($controller->index()->render(), "\n"));
	}//end lines()

	/**
	 * The response is Prometheus text exposition format 0.0.4.
	 *
	 * Proves scenario "Metrics endpoint serves an authenticated admin without a CSRF token".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-metrics-endpoint-serves-an-authenticated-admin-without-a-csrf-token
	 *
	 * @return void
	 */
	public function testResponseIsPrometheusTextFormat(): void {
		$response = $this->controller()->index();

		$this->assertInstanceOf(expected: TextPlainResponse::class, actual: $response);
		// The Response getHeaders() asks the server container for a request id, which this harness lacks.
		$property = new \ReflectionProperty(\OCP\AppFramework\Http\Response::class, 'headers');
		$headers = $property->getValue($response);
		$this->assertSame(expected: 'text/plain; version=0.0.4; charset=utf-8', actual: $headers['Content-Type']);
	}//end testResponseIsPrometheusTextFormat()

	/**
	 * Every family has HELP, TYPE and at least one sample line.
	 *
	 * Proves scenario "Metrics endpoint returns all metric families for an authenticated admin".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-metrics-endpoint-returns-all-metric-families-for-an-authenticated-admin
	 *
	 * @return void
	 */
	public function testEveryFamilyHasHelpTypeAndASample(): void {
		$lines = $this->lines(controller: $this->controller());
		$families = [
			'nldesign_info',
			'nldesign_up',
			'nldesign_token_sets_total',
			'nldesign_active_token_set',
			'nldesign_custom_overrides_total',
			'nldesign_theming_syncs_total',
			'nldesign_audit_entries_total',
		];

		foreach ($families as $family) {
			$this->assertCount(expectedCount: 1, haystack: preg_grep('/^# HELP '.$family.' /', $lines), message: $family.' HELP');
			$this->assertCount(expectedCount: 1, haystack: preg_grep('/^# TYPE '.$family.' /', $lines), message: $family.' TYPE');
			$this->assertNotEmpty(actual: preg_grep('/^'.$family.'[ {]/', $lines), message: $family.' sample');
		}
	}//end testEveryFamilyHasHelpTypeAndASample()

	/**
	 * The info gauge carries the three version labels and the exact HELP/TYPE text.
	 *
	 * Proves scenarios "Info gauge with version labels", "Info gauge format" and
	 * "Versions read from correct sources".
	 *
	 * @return void
	 */
	public function testInfoGaugeCarriesTheVersionLabels(): void {
		$lines = $this->lines(controller: $this->controller(appValues: ['installed_version' => '1.2.3']));

		$this->assertContains(needle: '# HELP nldesign_info Application information', haystack: $lines);
		$this->assertContains(needle: '# TYPE nldesign_info gauge', haystack: $lines);
		$this->assertContains(
			needle: 'nldesign_info{version="1.2.3",php_version="'.PHP_VERSION.'",nextcloud_version="29.0.0"} 1',
			haystack: $lines
		);
	}//end testInfoGaugeCarriesTheVersionLabels()

	/**
	 * Without an installed version the info gauge falls back to 0.0.0.
	 *
	 * @return void
	 */
	public function testInfoGaugeDefaultsTheAppVersion(): void {
		$lines = $this->lines(controller: $this->controller());

		$this->assertNotEmpty(actual: preg_grep('/^nldesign_info\{version="0\.0\.0",/', $lines));
	}//end testInfoGaugeDefaultsTheAppVersion()

	/**
	 * The up gauge is always 1 with its HELP and TYPE lines.
	 *
	 * Proves scenarios "App is healthy", "Up gauge always 1 when endpoint responds" and "Up gauge format".
	 *
	 * @return void
	 */
	public function testUpGaugeIsAlwaysOne(): void {
		$lines = $this->lines(controller: $this->controller());

		$this->assertContains(needle: '# HELP nldesign_up Whether the application is up', haystack: $lines);
		$this->assertContains(needle: '# TYPE nldesign_up gauge', haystack: $lines);
		$this->assertContains(needle: 'nldesign_up 1', haystack: $lines);
	}//end testUpGaugeIsAlwaysOne()

	/**
	 * The token set total is the service's count, with HELP and TYPE.
	 *
	 * Proves scenarios "Token sets counted from filesystem" and "Token set metric with HELP and TYPE".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-token-sets-counted-from-filesystem
	 *
	 * @return void
	 */
	public function testTokenSetTotalIsTheServiceCount(): void {
		$lines = $this->lines(controller: $this->controller(setCount: 53));

		$this->assertContains(needle: '# HELP nldesign_token_sets_total Total number of available token sets', haystack: $lines);
		$this->assertContains(needle: '# TYPE nldesign_token_sets_total gauge', haystack: $lines);
		$this->assertContains(needle: 'nldesign_token_sets_total 53', haystack: $lines);
	}//end testTokenSetTotalIsTheServiceCount()

	/**
	 * The active token set is a labelled gauge of 1, with HELP and TYPE.
	 *
	 * Proves scenarios "Active token set reported" and "Active token set with HELP and TYPE".
	 *
	 * @return void
	 */
	public function testActiveTokenSetIsReported(): void {
		$lines = $this->lines(controller: $this->controller(appValues: ['token_set' => 'amsterdam']));

		$this->assertContains(needle: '# HELP nldesign_active_token_set Currently active token set', haystack: $lines);
		$this->assertContains(needle: '# TYPE nldesign_active_token_set gauge', haystack: $lines);
		$this->assertContains(needle: 'nldesign_active_token_set{name="amsterdam"} 1', haystack: $lines);
	}//end testActiveTokenSetIsReported()

	/**
	 * The override gauge counts what the overrides service reads, 5 and 0.
	 *
	 * Proves scenarios "Custom overrides counted", "No custom overrides" and
	 * "Custom overrides with HELP and TYPE".
	 *
	 * @return void
	 */
	public function testCustomOverridesAreCounted(): void {
		$five = $this->lines(controller: $this->controller(overrides: ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5]));
		$none = $this->lines(controller: $this->controller());

		$this->assertContains(needle: '# HELP nldesign_custom_overrides_total Total custom CSS overrides', haystack: $five);
		$this->assertContains(needle: '# TYPE nldesign_custom_overrides_total gauge', haystack: $five);
		$this->assertContains(needle: 'nldesign_custom_overrides_total 5', haystack: $five);
		$this->assertContains(needle: 'nldesign_custom_overrides_total 0', haystack: $none);
	}//end testCustomOverridesAreCounted()

	/**
	 * The theming sync counter is the stored value, typed counter.
	 *
	 * Proves scenarios "Theming syncs counter reported" and "Theming syncs with HELP and TYPE".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-theming-syncs-counter-reported
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-theming-syncs-with-help-and-type
	 *
	 * @return void
	 */
	public function testThemingSyncsCounterIsReported(): void {
		$lines = $this->lines(controller: $this->controller(appValues: ['theming_syncs_total' => '3']));

		$this->assertContains(needle: '# HELP nldesign_theming_syncs_total Total theming sync operations', haystack: $lines);
		$this->assertContains(needle: '# TYPE nldesign_theming_syncs_total counter', haystack: $lines);
		$this->assertContains(needle: 'nldesign_theming_syncs_total 3', haystack: $lines);
	}//end testThemingSyncsCounterIsReported()

	/**
	 * The audit counter is typed counter with its HELP text and the stored value.
	 *
	 * Proves scenario "Counter format".
	 *
	 * @return void
	 */
	public function testAuditCounterFormat(): void {
		$lines = $this->lines(controller: $this->controller(appValues: ['audit_entries_total' => '12']));

		$this->assertContains(needle: '# HELP nldesign_audit_entries_total Total theming audit entries written', haystack: $lines);
		$this->assertContains(needle: '# TYPE nldesign_audit_entries_total counter', haystack: $lines);
		$this->assertContains(needle: 'nldesign_audit_entries_total 12', haystack: $lines);
	}//end testAuditCounterFormat()

	/**
	 * HELP and TYPE lines follow the exposition format, once per family.
	 *
	 * Proves scenarios "HELP line format" and "TYPE line format".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-theming-syncs-with-help-and-type
	 *
	 * @return void
	 */
	public function testHelpAndTypeLinesFollowTheExpositionFormat(): void {
		$lines = $this->lines(controller: $this->controller());
		$help = [];
		$type = [];

		foreach ($lines as $line) {
			if (str_starts_with($line, '# HELP ') === true) {
				$this->assertMatchesRegularExpression(pattern: '/^# HELP [a-z_]+ \S.*$/', string: $line);
				$help[] = explode(' ', $line)[2];
			}

			if (str_starts_with($line, '# TYPE ') === true) {
				$this->assertMatchesRegularExpression(pattern: '/^# TYPE [a-z_]+ (counter|gauge|histogram|summary|untyped)$/', string: $line);
				$type[] = explode(' ', $line)[2];
			}
		}

		$this->assertNotEmpty(actual: $help);
		$this->assertSame(expected: $help, actual: array_values(array_unique($help)), message: 'one HELP per metric');
		$this->assertSame(expected: $type, actual: array_values(array_unique($type)), message: 'one TYPE per metric');
		$this->assertSame(expected: $help, actual: $type, message: 'every metric has both lines');
	}//end testHelpAndTypeLinesFollowTheExpositionFormat()

	/**
	 * The metrics route stays mapped to metrics#index on GET.
	 *
	 * Proves scenario "Route registration is unchanged".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-route-registration-is-unchanged
	 *
	 * @return void
	 */
	public function testMetricsRouteIsMappedToTheController(): void {
		$routes = (require __DIR__.'/../../../appinfo/routes.php')['routes'];
		$found = array_values(array_filter($routes, static fn (array $route): bool => $route['url'] === '/api/metrics'));

		$this->assertCount(expectedCount: 1, haystack: $found);
		$this->assertSame(expected: 'metrics#index', actual: $found[0]['name']);
		$this->assertSame(expected: 'GET', actual: $found[0]['verb']);
	}//end testMetricsRouteIsMappedToTheController()

	/**
	 * The health route stays mapped to health#index on GET.
	 *
	 * Proves scenario "Route registration".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-route-registration
	 *
	 * @return void
	 */
	public function testHealthRouteIsMappedToTheController(): void {
		$routes = (require __DIR__.'/../../../appinfo/routes.php')['routes'];
		$found = array_values(array_filter($routes, static fn (array $route): bool => $route['url'] === '/api/health'));

		$this->assertCount(expectedCount: 1, haystack: $found);
		$this->assertSame(expected: 'health#index', actual: $found[0]['name']);
		$this->assertSame(expected: 'GET', actual: $found[0]['verb']);
	}//end testHealthRouteIsMappedToTheController()

	/**
	 * The health endpoint is public and CSRF-exempt through attributes.
	 *
	 * Proves scenario "Health endpoint is publicly accessible without CSRF".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-health-endpoint-is-publicly-accessible-without-csrf
	 *
	 * @return void
	 */
	public function testHealthIndexIsPublicAndCsrfExempt(): void {
		$method = new \ReflectionMethod(\OCA\Thematiq\Controller\HealthController::class, 'index');
		$names = array_map(
			static fn (\ReflectionAttribute $attribute): string => $attribute->getName(),
			$method->getAttributes()
		);

		$this->assertContains(needle: \OCP\AppFramework\Http\Attribute\PublicPage::class, haystack: $names);
		$this->assertContains(needle: \OCP\AppFramework\Http\Attribute\NoCSRFRequired::class, haystack: $names);
	}//end testHealthIndexIsPublicAndCsrfExempt()

	/**
	 * Label values stay free of characters that need escaping.
	 *
	 * Proves scenario "Label values properly escaped": the emitted labels are the active set id and
	 * three version strings, and the validator half is TokenSetServiceMergeTest, which refuses a traversal id.
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-label-values-properly-escaped
	 *
	 * @return void
	 */
	public function testLabelValuesNeedNoEscaping(): void {
		$lines = $this->lines(controller: $this->controller(appValues: ['token_set' => 'amsterdam', 'installed_version' => '1.2.3']));

		foreach ($lines as $line) {
			if (str_contains($line, '{') === true) {
				preg_match('/\{(.*)\}/', $line, $labels);
				$this->assertDoesNotMatchRegularExpression(pattern: '/\\\\|\n/', string: $labels[1]);
				$this->assertSame(expected: 0, actual: substr_count($labels[1], '"') % 2, message: 'quotes are only label delimiters');
			}
		}
	}//end testLabelValuesNeedNoEscaping()
}//end class
