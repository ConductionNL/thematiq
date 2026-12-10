<?php

/**
 * Unit tests for ConfigSourceService: apply the package named in config.php when it changed.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/theme-as-code/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\BrandingPackageReader;
use OCA\Thematiq\Service\BrandingPackageService;
use OCA\Thematiq\Service\ConfigBundleService;
use OCA\Thematiq\Service\ConfigSourceClock;
use OCA\Thematiq\Service\ConfigSourceLock;
use OCA\Thematiq\Service\ConfigSourceService;
use OCA\Thematiq\Service\ConfigSourceSteps;
use OCA\Thematiq\Service\ThemingAuditService;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\Lock\ILockingProvider;
use OCP\Lock\LockedException;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Tests for the declarative configuration source.
 */
class ConfigSourceServiceTest extends TestCase {

	/**
	 * In-memory app config.
	 *
	 * @var array<string, string>
	 */
	private array $app = [];

	/**
	 * In-memory system config.
	 *
	 * @var array<string, mixed>
	 */
	private array $system = [];

	/**
	 * Audit entries written.
	 *
	 * @var array<int, array{0: string, 1: array<string, mixed>}>
	 */
	private array $audited = [];

	/**
	 * Error log lines.
	 *
	 * @var array<int, string>
	 */
	private array $errors = [];

	/**
	 * Packages imported.
	 *
	 * @var int
	 */
	private int $imports = 0;

	/**
	 * What the service did, in order: lock calls, cache clears, imports and log lines.
	 *
	 * @var array<int, string>
	 */
	private array $trail = [];

	/**
	 * What the package import answers.
	 *
	 * @var array<string, mixed>
	 */
	private array $importResult = ['valid' => true, 'revision' => '3f2a9c1', 'hash' => 'sha256:x'];

	/**
	 * The running configuration the bundle export returns.
	 *
	 * @var array<string, mixed>
	 */
	private array $running = ['config' => ['tokenSet' => 'rijkshuisstijl']];

	/**
	 * Temporary package directory.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * Whether the lock is held by someone else.
	 *
	 * @var bool
	 */
	private bool $lockBusy = false;

	/**
	 * Run while the lock is taken, as another replica finishing its apply.
	 *
	 * @var callable|null
	 */
	private $whileWaitingForTheLock = null;

	/**
	 * Set up a package on disk.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->dir = sys_get_temp_dir() . '/thematiq-source-' . uniqid();
		mkdir($this->dir, 0777, true);
		file_put_contents($this->dir . '/bundle.json', '{"format":"nldesign-config-bundle"}');
		$this->system['thematiq.config_source'] = $this->dir;
	}//end setUp()

	/**
	 * Remove the package.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->dir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * The service under test.
	 *
	 * @return ConfigSourceService The service.
	 */
	private function service(): ConfigSourceService {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getSystemValueString')->willReturnCallback(fn (string $key, string $default = '') => (string)($this->system[$key] ?? $default));
		$config->method('getSystemValueBool')->willReturnCallback(fn (string $key, bool $default = false) => (bool)($this->system[$key] ?? $default));
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->app[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->app[$key] = (string)$value;
			}
		);
		$config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				unset($this->app[$key]);
			}
		);

		$packages = $this->createMock(originalClassName: BrandingPackageService::class);
		$packages->method('import')->willReturnCallback(
			function (): array {
				$this->imports++;
				$this->trail[] = 'import';

				return $this->importResult;
			}
		);

		$bundles = $this->createMock(originalClassName: ConfigBundleService::class);
		$bundles->method('export')->willReturnCallback(fn (): array => $this->running + ['exportedAt' => uniqid()]);

		$audit = $this->createMock(originalClassName: ThemingAuditService::class);
		$audit->method('log')->willReturnCallback(
			function (string $action, array $context = []): void {
				$this->audited[] = [$action, $context];
			}
		);

		$locking = $this->createMock(originalClassName: ILockingProvider::class);
		$locking->method('acquireLock')->willReturnCallback(
			function (string $name, int $type): void {
				$this->trail[] = 'acquire ' . $name . ' ' . $type;
				if ($this->lockBusy === true) {
					throw new LockedException('thematiq-config-source');
				}

				if ($this->whileWaitingForTheLock !== null) {
					($this->whileWaitingForTheLock)();
				}
			}
		);

		$locking->method('releaseLock')->willReturnCallback(
			function (string $name, int $type): void {
				$this->trail[] = 'release ' . $name . ' ' . $type;
			}
		);
		$appConfig = $this->createMock(originalClassName: IAppConfig::class);
		$appConfig->method('clearCache')->willReturnCallback(
			function (): void {
				$this->trail[] = 'clearCache';
			}
		);

		$time = $this->createMock(originalClassName: ITimeFactory::class);
		$time->method('getTime')->willReturn(1790000000);

		$logger = $this->createMock(originalClassName: LoggerInterface::class);
		$logger->method('error')->willReturnCallback(
			function (string $message): void {
				$this->errors[] = $message;
				$this->trail[] = 'error';
			}
		);
		$logger->method('info')->willReturnCallback(
			function (string $message): void {
				$this->trail[] = 'info ' . $message;
			}
		);

		return new ConfigSourceService(
			config: $config,
			steps: new ConfigSourceSteps(
				reader: new BrandingPackageReader(),
				packageService: $packages,
				bundleService: $bundles,
				audit: $audit
			),
			lock: new ConfigSourceLock(
				locking: $locking,
				appConfig: $appConfig
			),
			clock: new ConfigSourceClock(
				time: $time,
				logger: $logger
			)
		);
	}//end service()

	/**
	 * No source set: nothing happens.
	 *
	 * @return void
	 */
	public function testUnconfiguredDoesNothing(): void {
		unset($this->system['thematiq.config_source']);

		$this->assertSame(expected: 'unconfigured', actual: $this->service()->applyIfChanged()['status']);
		$this->assertSame(expected: 0, actual: $this->imports);
		$this->assertSame(expected: ['managed' => false], actual: $this->service()->getStatus());
	}//end testUnconfiguredDoesNothing()

	/**
	 * A changed, valid package is applied and audited as the system with the revision.
	 *
	 * @return void
	 */
	public function testChangedValidPackageIsAppliedAndAudited(): void {
		$result = $this->service()->applyIfChanged();

		$this->assertSame(expected: 'applied', actual: $result['status']);
		$this->assertSame(expected: 1, actual: $this->imports);
		$this->assertSame(expected: '3f2a9c1', actual: $this->app['config_source_applied_revision']);
		$this->assertSame(expected: '1790000000', actual: $this->app['config_source_applied_at']);
		$this->assertCount(expectedCount: 1, haystack: $this->audited);
		$this->assertSame(expected: 'config_imported', actual: $this->audited[0][0]);
		$this->assertSame(expected: 'system', actual: $this->audited[0][1]['actor']);
		$this->assertSame(expected: 'deployment', actual: $this->audited[0][1]['source']);
		$this->assertSame(expected: '3f2a9c1', actual: $this->audited[0][1]['revision']);
	}//end testChangedValidPackageIsAppliedAndAudited()

	/**
	 * An unchanged package writes no configuration and no audit entry.
	 *
	 * @return void
	 */
	public function testUnchangedPackageIsNotAppliedAgain(): void {
		$this->service()->applyIfChanged();
		$before = $this->app;
		$this->audited = [];

		$result = $this->service()->applyIfChanged();

		$this->assertSame(expected: 'unchanged', actual: $result['status']);
		$this->assertSame(expected: 1, actual: $this->imports);
		$this->assertSame(expected: $before, actual: $this->app);
		$this->assertSame(expected: [], actual: $this->audited);
	}//end testUnchangedPackageIsNotAppliedAgain()

	/**
	 * A changed, invalid package changes nothing, records the error, and logs once per hash.
	 *
	 * @return void
	 */
	public function testChangedInvalidPackageChangesNothingAndLogsOnce(): void {
		$this->importResult = ['valid' => false, 'errors' => [['section' => 'customTokenSets', 'id' => 'custom-gemeente', 'message' => 'Token not allowed.']]];

		$first = $this->service()->applyIfChanged();
		$this->service()->applyIfChanged();

		$this->assertSame(expected: 'failed', actual: $first['status']);
		$this->assertArrayNotHasKey(key: 'config_source_applied_hash', array: $this->app);
		$this->assertSame(expected: [], actual: $this->audited);
		$this->assertCount(expectedCount: 1, haystack: $this->errors, message: 'One log line per distinct package hash.');
		$status = $this->service()->getStatus();
		$this->assertSame(expected: 'custom-gemeente', actual: $status['lastError']['errors'][0]['id']);
		$this->assertSame(expected: gmdate(format: 'c', timestamp: 1790000000), actual: $status['lastError']['at']);

		file_put_contents($this->dir . '/REVISION', 'next');
		$this->service()->applyIfChanged();
		$this->assertCount(expectedCount: 2, haystack: $this->errors, message: 'A new package hash logs again.');
	}//end testChangedInvalidPackageChangesNothingAndLogsOnce()

	/**
	 * Reverting a broken package to the one already applied clears its error.
	 *
	 * @return void
	 */
	public function testRevertingToTheAppliedPackageClearsTheError(): void {
		$this->service()->applyIfChanged();

		file_put_contents($this->dir . '/REVISION', 'broken');
		$this->importResult = ['valid' => false, 'errors' => [['section' => 'package', 'message' => 'Broken.']]];
		$this->service()->applyIfChanged();
		$this->assertNotNull(actual: $this->service()->getStatus()['lastError']);

		unlink($this->dir . '/REVISION');
		$result = $this->service()->applyIfChanged();

		$this->assertSame(expected: 'unchanged', actual: $result['status']);
		$this->assertNull(actual: $this->service()->getStatus()['lastError']);
	}//end testRevertingToTheAppliedPackageClearsTheError()

	/**
	 * A package another replica applied while this one waited for the lock is
	 * not applied a second time.
	 *
	 * @return void
	 */
	public function testAPackageAppliedWhileWaitingForTheLockIsNotAppliedAgain(): void {
		$hash = (new BrandingPackageReader())->hash(path: $this->dir);
		$this->whileWaitingForTheLock = function () use ($hash): void {
			$this->app['config_source_applied_hash'] = $hash;
		};

		$result = $this->service()->applyIfChanged();

		$this->assertSame(expected: 'unchanged', actual: $result['status']);
		$this->assertSame(expected: 0, actual: $this->imports);
		$this->assertSame(expected: [], actual: $this->audited);
	}//end testAPackageAppliedWhileWaitingForTheLockIsNotAppliedAgain()

	/**
	 * A path that does not exist fails without an import.
	 *
	 * @return void
	 */
	public function testMissingPathFails(): void {
		$this->system['thematiq.config_source'] = $this->dir . '/nope';

		$result = $this->service()->applyIfChanged();

		$this->assertSame(expected: 'failed', actual: $result['status']);
		$this->assertSame(expected: 'package', actual: $result['errors'][0]['section']);
		$this->assertSame(expected: 0, actual: $this->imports);
	}//end testMissingPathFails()

	/**
	 * Another replica holding the lock: nothing is applied.
	 *
	 * @return void
	 */
	public function testBusyLockSkips(): void {
		$this->lockBusy = true;

		$this->assertSame(expected: 'busy', actual: $this->service()->applyIfChanged()['status']);
		$this->assertSame(expected: 0, actual: $this->imports);
	}//end testBusyLockSkips()

	/**
	 * Status names the path and revision, and shows drift after a web change.
	 *
	 * @return void
	 */
	public function testStatusShowsRevisionAndDrift(): void {
		$this->system['thematiq.config_source_lock'] = true;
		$this->service()->applyIfChanged();

		$status = $this->service()->getStatus();
		$this->assertTrue(condition: $status['managed']);
		$this->assertSame(expected: $this->dir, actual: $status['path']);
		$this->assertSame(expected: '3f2a9c1', actual: $status['revision']);
		$this->assertTrue(condition: $status['locked']);
		$this->assertFalse(condition: $status['drift']);

		$this->running['config']['tokenSet'] = 'amsterdam';
		$this->assertTrue(condition: $this->service()->getStatus()['drift']);
	}//end testStatusShowsRevisionAndDrift()

	/**
	 * The lock only counts while a source is set.
	 *
	 * @return void
	 */
	public function testLockNeedsASource(): void {
		$this->system['thematiq.config_source_lock'] = true;
		$this->assertTrue(condition: $this->service()->isLocked());

		unset($this->system['thematiq.config_source']);
		$this->assertFalse(condition: $this->service()->isLocked());
	}//end testLockNeedsASource()
	/**
	 * Golden: what each apply does under the lock, in order, and what it answers.
	 *
	 * @return void
	 */
	public function testTheLockedApplyGolden(): void {
		$hash = (new BrandingPackageReader())->hash(path: $this->dir);
		$runs = [];
		$run = function (string $name, bool $force) use (&$runs, $hash): void {
			$this->trail = [];
			$result = $this->service()->applyIfChanged(force: $force);
			$runs[$name] = str_replace([$hash, $this->dir], ['H', 'DIR'], (string)json_encode([$result, $this->trail], JSON_UNESCAPED_SLASHES));
		};

		$run('first', false);
		$run('unchanged', false);
		$run('forced', true);
		$this->importResult = ['valid' => false, 'errors' => [['section' => 'package', 'message' => 'Broken.']]];
		$run('forced-invalid', true);
		$this->lockBusy = true;
		$run('busy-forced', true);
		$run('busy-unchanged', false);

		$lock = 'thematiq-config-source ' . ILockingProvider::LOCK_EXCLUSIVE;
		$this->assertSame(
			expected: [
				'first' => '[{"status":"applied","revision":"3f2a9c1","hash":"H"},["acquire ' . $lock . '","clearCache","import","info thematiq: applied the branding package from DIR (3f2a9c1).","release ' . $lock . '"]]',
				'unchanged' => '[{"status":"unchanged","hash":"H"},[]]',
				'forced' => '[{"status":"applied","revision":"3f2a9c1","hash":"H"},["acquire ' . $lock . '","clearCache","import","info thematiq: applied the branding package from DIR (3f2a9c1).","release ' . $lock . '"]]',
				'forced-invalid' => '[{"status":"failed","errors":[{"section":"package","message":"Broken."}],"hash":"H"},["acquire ' . $lock . '","clearCache","import","error","release ' . $lock . '"]]',
				'busy-forced' => '[{"status":"busy"},["acquire ' . $lock . '"]]',
				'busy-unchanged' => '[{"status":"unchanged","hash":"H"},[]]',
			],
			actual: $runs
		);
		$this->assertSame(
			expected: [['config_imported', ['actor' => 'system', 'source' => 'deployment', 'revision' => '3f2a9c1', 'hash' => $hash]]],
			actual: array_slice($this->audited, 0, 1)
		);
		$this->assertCount(expectedCount: 2, haystack: $this->audited);
	}//end testTheLockedApplyGolden()

	/**
	 * A revision-less package is reported and audited by its hash; the status shows what was stored.
	 *
	 * @return void
	 */
	public function testARevisionlessApplyAndAFreshStatus(): void {
		$this->assertSame(
			expected: ['managed' => true, 'path' => $this->dir, 'locked' => false, 'revision' => null, 'appliedAt' => null, 'lastError' => null, 'drift' => false],
			actual: $this->service()->getStatus()
		);

		$hash = (new BrandingPackageReader())->hash(path: $this->dir);
		$this->importResult = ['valid' => true, 'revision' => ''];
		$this->assertSame(expected: ['status' => 'applied', 'revision' => null, 'hash' => $hash], actual: $this->service()->applyIfChanged());
		$this->assertSame(expected: 'info thematiq: applied the branding package from ' . $this->dir . ' (' . $hash . ').', actual: $this->trail[3]);
		$this->assertNull(actual: $this->audited[0][1]['revision']);

		$this->app['config_source_last_error'] = 'not json';
		$status = $this->service()->getStatus();
		$this->assertSame(expected: [null, null, gmdate('c', 1790000000), false], actual: [$status['revision'], $status['lastError'], $status['appliedAt'], $status['drift']]);
	}//end testARevisionlessApplyAndAFreshStatus()

	/**
	 * Drift follows an uploaded font's name, role and size, never its bytes or the order of the manifest.
	 *
	 * @return void
	 */
	public function testDriftFollowsTheFontManifestByNameRoleAndSize(): void {
		$this->running['customFonts'] = [
			'manifest' => [
				'b-font' => ['name' => 'Body Sans', 'role' => 'body', 'size' => 2048, 'uploadedAt' => 1],
				'a-font' => ['name' => 'Heading Serif', 'role' => 'heading', 'size' => 1024, 'uploadedAt' => 1],
			],
			'files' => ['a-font' => 'AAAA'],
		];
		$this->service()->applyIfChanged();
		$this->assertFalse(condition: $this->service()->getStatus()['drift']);

		// Another upload time, other bytes and another order: the same fonts.
		$this->running['customFonts'] = [
			'manifest' => [
				'a-font' => ['name' => 'Heading Serif', 'role' => 'heading', 'size' => 1024, 'uploadedAt' => 2],
				'b-font' => ['name' => 'Body Sans', 'role' => 'body', 'size' => 2048, 'uploadedAt' => 2],
			],
			'files' => ['a-font' => 'BBBB'],
		];
		$this->assertFalse(condition: $this->service()->getStatus()['drift']);

		$this->running['customFonts']['manifest']['a-font']['role'] = 'body';
		$this->assertTrue(condition: $this->service()->getStatus()['drift']);
	}//end testDriftFollowsTheFontManifestByNameRoleAndSize()
}//end class
