<?php

/**
 * Unit tests for HealthController: the engine's verdict reaches the response.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/prometheus-metrics/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\HealthController;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;
use Psr\Container\ContainerInterface;

/**
 * The OpenRegister AppHost engine runs the manifest's checks and resolves the
 * status and HTTP code (its own suite covers that policy:
 * openregister tests/Unit/AppHost/HealthCheckExecutorTest.php). What thematiq
 * owns is carrying that verdict into the `{status, app, version, checks}`
 * envelope unchanged, which a live instance cannot be made to show on demand:
 * neither a failing database nor a failing filesystem check can be induced
 * from a browser. These tests feed the controller an engine verdict and
 * assert the response it renders.
 */
class HealthControllerEngineResultTest extends TestCase {

	/**
	 * Build a controller whose container hands back a fake engine.
	 *
	 * @param string $status The engine's overall status.
	 * @param array<string,string> $checks The engine's per-check results.
	 * @param int $httpCode The HTTP code the engine's policy resolved.
	 * @param bool $cors Whether the manifest allows cross-origin reads.
	 *
	 * @return HealthController
	 */
	private function controllerWithEngineResult(string $status, array $checks, int $httpCode, bool $cors = false): HealthController {
		$manifest = new class {
			/**
			 * The cors.
			 *
			 * @var bool
			 */
			public bool $cors = false;
		};
		$manifest->cors = $cors;

		$loader = new class($manifest) {
			/**
			 * Constructor.
			 *
			 * @param object $manifest The manifest.
			 */
			public function __construct(
				private object $manifest,
			) {
			}

			/**
			 * Load.
			 *
			 * @param string $appId The app id.
			 * @return object
			 */
			public function load(string $appId): object {
				return $this->manifest;
			}

			/**
			 * App version.
			 *
			 * @param string $appId The app id.
			 * @return string
			 */
			public function appVersion(string $appId): string {
				return '9.9.9';
			}
		};

		$result = new class($status, $checks, $httpCode) {
			/**
			 * Constructor.
			 *
			 * @param string $status The status.
			 * @param array $checks The checks.
			 * @param int $httpStatusCode The http status code.
			 */
			public function __construct(
				public string $status,
				public array $checks,
				public int $httpStatusCode,
			) {
			}
		};

		$executor = new class($result) {
			/**
			 * Constructor.
			 *
			 * @param object $result The result.
			 */
			public function __construct(
				private object $result,
			) {
			}

			/**
			 * Execute.
			 *
			 * @param object $manifest The manifest.
			 * @return object
			 */
			public function execute(object $manifest): object {
				return $this->result;
			}
		};

		$container = $this->createMock(type: ContainerInterface::class);
		$container->method('get')->willReturnMap([
			['OCA\\OpenRegister\\AppHost\\Observability\\ManifestLoader', $loader],
			['OCA\\OpenRegister\\AppHost\\Observability\\HealthCheckExecutor', $executor],
		]);

		return new HealthController(
			request: $this->createMock(type: IRequest::class),
			config: $this->createMock(type: IConfig::class),
			container: $container
		);
	}//end controllerWithEngineResult()

	/**
	 * A failed critical check (engine status `error`, 503 under adr006)
	 * reaches the response as HTTP 503 with the failing check intact.
	 *
	 * Proves openspec/specs/prometheus-metrics/spec.md, scenario "Critical
	 * check failure yields 503 under adr006 policy".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-critical-check-failure-yields-503-under-adr006-policy
	 *
	 * @return void
	 */
	public function testCriticalEngineFailureIsServedAs503(): void {
		$response = $this->controllerWithEngineResult(
			status: 'error',
			checks: ['database' => 'failed: database unreachable', 'filesystem' => 'ok', 'thematiq' => 'ok'],
			httpCode: 503
		)->index();

		$this->assertSame(expected: 503, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertSame(expected: 'error', actual: $data['status']);
		$this->assertSame(expected: 'thematiq', actual: $data['app']);
		$this->assertSame(expected: '9.9.9', actual: $data['version']);
		$this->assertStringStartsWith(prefix: 'failed', string: $data['checks']['database']);
	}//end testCriticalEngineFailureIsServedAs503()

	/**
	 * A failed degraded check (engine status `degraded`, still 200 under
	 * adr006) reaches the response as HTTP 200 with status `degraded`.
	 *
	 * Proves openspec/specs/prometheus-metrics/spec.md, scenario "Degraded
	 * filesystem check does not error the overall status".
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-degraded-filesystem-check-does-not-error-the-overall-status
	 *
	 * @return void
	 */
	public function testDegradedFilesystemIsServedAs200Degraded(): void {
		$response = $this->controllerWithEngineResult(
			status: 'degraded',
			checks: ['database' => 'ok', 'filesystem' => 'failed: temp dir not writable', 'thematiq' => 'ok'],
			httpCode: 200
		)->index();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertSame(expected: 'degraded', actual: $data['status']);
		$this->assertStringStartsWith(prefix: 'failed', string: $data['checks']['filesystem']);
		$this->assertSame(expected: 'ok', actual: $data['checks']['database']);
	}//end testDegradedFilesystemIsServedAs200Degraded()

	/**
	 * A healthy engine result is served as the ADR-006 envelope: exactly
	 * `status`, `app`, `version` and `checks`, every check `ok`, and the keys
	 * of `checks` are the ids the manifest declares.
	 *
	 * Proves openspec/specs/prometheus-metrics/spec.md, scenario "Health check
	 * returns the canonical envelope".
	 *
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-health-check-returns-the-canonical-envelope
	 *
	 * @return void
	 */
	public function testAHealthyResultIsTheCanonicalEnvelope(): void {
		$manifest = json_decode(
			json: (string)file_get_contents(__DIR__ . '/../../../src/manifest.json'),
			associative: true
		);
		$declared = array_column(array: $manifest['observability']['health']['checks'], column_key: 'id');

		$response = $this->controllerWithEngineResult(
			status: 'ok',
			checks: array_fill_keys(keys: $declared, value: 'ok'),
			httpCode: 200
		)->index();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$data = $response->getData();
		$keys = array_keys(array: $data);
		sort(array: $keys);
		$this->assertSame(expected: ['app', 'checks', 'status', 'version'], actual: $keys);
		$this->assertSame(expected: 'ok', actual: $data['status']);
		$this->assertSame(expected: 'thematiq', actual: $data['app']);
		$this->assertSame(expected: $declared, actual: array_keys(array: $data['checks']));
		$this->assertSame(expected: ['database', 'filesystem', 'thematiq'], actual: $declared);
		$this->assertSame(expected: ['ok'], actual: array_values(array: array_unique(array: $data['checks'])));
	}//end testAHealthyResultIsTheCanonicalEnvelope()

	/**
	 * The controller does not hand-roll checks: the `checks` it serves are
	 * exactly the engine's, with no check added or dropped.
	 *
	 * Proves openspec/specs/prometheus-metrics/spec.md, scenario "Health
	 * controller is engine-owned".
	 *
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-health-controller-is-engine-owned
	 *
	 * @return void
	 */
	public function testTheServedChecksAreExactlyTheEnginesChecks(): void {
		$response = $this->controllerWithEngineResult(
			status: 'degraded',
			checks: ['declared-by-the-manifest' => 'ok', 'another-one' => 'failed: reason'],
			httpCode: 207
		)->index();

		$this->assertSame(expected: 207, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertSame(expected: 'degraded', actual: $data['status']);
		$this->assertSame(
			expected: ['declared-by-the-manifest' => 'ok', 'another-one' => 'failed: reason'],
			actual: $data['checks']
		);
	}//end testTheServedChecksAreExactlyTheEnginesChecks()

	/**
	 * Without OpenRegister the engine cannot be resolved, and the probe still
	 * answers: HTTP 200, `degraded`, `checks.openregister: unavailable`.
	 *
	 * Proves openspec/specs/prometheus-metrics/spec.md, scenario "Nextcloud
	 * boots when OpenRegister is absent" (the response half).
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-nextcloud-boots-when-openregister-is-absent
	 *
	 * @return void
	 */
	public function testEngineAbsentDegradesTo200(): void {
		$container = $this->createMock(type: ContainerInterface::class);
		$container->method('get')->willThrowException(new \RuntimeException('class not found'));

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturn('1.0.0');

		$response = (new HealthController(
			request: $this->createMock(type: IRequest::class),
			config: $config,
			container: $container
		))->index();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(
			expected: ['status' => 'degraded', 'app' => 'thematiq', 'version' => '1.0.0', 'checks' => ['openregister' => 'unavailable']],
			actual: $response->getData()
		);
	}//end testEngineAbsentDegradesTo200()

	/**
	 * The controller names OpenRegister classes only as strings, never in a
	 * position the autoloader resolves (`extends`, `implements`, `use`, a
	 * type), so Nextcloud's router can reflect it on an instance without
	 * OpenRegister.
	 *
	 * Proves openspec/specs/prometheus-metrics/spec.md, scenario "Nextcloud
	 * boots when OpenRegister is absent" (the boot half).
	 * @spec openspec/specs/prometheus-metrics/spec.md#scenario-nextcloud-boots-when-openregister-is-absent
	 *
	 * @return void
	 */
	public function testControllerNamesNoOpenRegisterClassInCode(): void {
		$source = (string)file_get_contents(__DIR__ . '/../../../lib/Controller/HealthController.php');

		$this->assertDoesNotMatchRegularExpression(pattern: '/^use\s+OCA\\\\OpenRegister\\\\/m', string: $source);
		$this->assertMatchesRegularExpression(pattern: '/^class HealthController extends Controller \{$/m', string: $source);
		$this->assertSame(expected: 'OCP\AppFramework\Controller', actual: get_parent_class(HealthController::class));
	}//end testControllerNamesNoOpenRegisterClassInCode()
	/**
	 * The exact body, status and headers with and without cross-origin reads.
	 *
	 * @return void
	 */
	public function testTheExactAnswerWithAndWithoutCors(): void {
		$headers = static fn (\OCP\AppFramework\Http\Response $response): array => array_intersect_key(
			(new \ReflectionProperty(\OCP\AppFramework\Http\Response::class, 'headers'))->getValue($response),
			['Access-Control-Allow-Origin' => 1, 'Access-Control-Allow-Methods' => 1]
		);
		foreach ([false => [], true => ['Access-Control-Allow-Origin' => '*', 'Access-Control-Allow-Methods' => 'GET, OPTIONS']] as $cors => $expected) {
			$response = $this->controllerWithEngineResult(status: 'ok', checks: ['database' => 'ok'], httpCode: 200, cors: (bool)$cors)->index();
			$this->assertSame(
				expected: [200, ['status' => 'ok', 'app' => 'thematiq', 'version' => '9.9.9', 'checks' => ['database' => 'ok']], $expected],
				actual: [$response->getStatus(), $response->getData(), $headers($response)]
			);
		}
	}//end testTheExactAnswerWithAndWithoutCors()
}//end class
