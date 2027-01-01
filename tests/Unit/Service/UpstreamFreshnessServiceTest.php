<?php

/**
 * Unit tests for UpstreamFreshnessService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/upstream-freshness/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\UpstreamFreshnessService;
use OCP\Http\Client\IClient;
use OCP\Http\Client\IClientService;
use OCP\Http\Client\IResponse;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Covers openspec/specs/upstream-freshness/spec.md: the disabled/zero-egress
 * path, the 304 steady state, the 200-with-attributed-change path, the
 * generic-notice fallback, silent failure containment, the custom-set /
 * no-upstreamRef exclusion, dismissal-and-resurface semantics, and the
 * two-request-per-run hard cap.
 */
class UpstreamFreshnessServiceTest extends TestCase {

	/**
	 * In-memory app config store backing the IConfig mock, so getAppValue()/
	 * setAppValue() behave like real persisted state across one test.
	 *
	 * @var array<string, string>
	 */
	private array $configStore = [];

	/**
	 * Reset the fake config store before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->configStore = [];
	}//end setUp()

	/**
	 * Build an IConfig mock backed by $this->configStore.
	 *
	 * @return IConfig
	 */
	private function makeConfig(): IConfig {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			function (string $app, string $key, $default = '') {
				return ($this->configStore[$key] ?? $default);
			}
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value) {
				$this->configStore[$key] = $value;
			}
		);

		return $config;
	}//end makeConfig()

	/**
	 * Build the service under test, with a stubbed TokenSetService and an
	 * optionally-supplied IClientService / LoggerInterface mock.
	 *
	 * @param array<int, array<string, mixed>> $tokenSets The installed token sets TokenSetService returns.
	 * @param IClientService|null $clientService An optional pre-configured client service mock.
	 * @param LoggerInterface|null $logger An optional pre-configured logger mock.
	 *
	 * @return UpstreamFreshnessService
	 */
	private function makeService(
		array $tokenSets = [],
		?IClientService $clientService = null,
		?LoggerInterface $logger = null,
	): UpstreamFreshnessService {
		$tokenSetService = $this->createMock(type: TokenSetService::class);
		$tokenSetService->method('getAvailableTokenSets')->willReturn($tokenSets);

		return new UpstreamFreshnessService(
			config: $this->makeConfig(),
			clientService: ($clientService ?? $this->createMock(type: IClientService::class)),
			tokenSetService: $tokenSetService,
			logger: ($logger ?? $this->createMock(type: LoggerInterface::class))
		);
	}//end makeService()

	/**
	 * (a) Disabled ⇒ runCheck() performs zero HTTP calls.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-default-is-off-with-no-egress
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-admin-enables-the-check-knowingly
	 */
	public function testDisabledPerformsZeroHttpCalls(): void {
		$clientService = $this->createMock(type: IClientService::class);
		$clientService->expects($this->never())->method('newClient');

		$service = $this->makeService(tokenSets: [], clientService: $clientService);

		$this->assertFalse(condition: $service->isEnabled());
		$service->runCheck();

		$this->assertNull(actual: $service->getStatus()['lastChecked']);
	}//end testDisabledPerformsZeroHttpCalls()

	/**
	 * (b) 304 ⇒ only upstream_checked_at updated, no notices.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-steady-state-is-one-cheap-request
	 */
	public function test304OnlyUpdatesCheckedAtAndProducesNoNotices(): void {
		$response = $this->createMock(type: IResponse::class);
		$response->method('getStatusCode')->willReturn(304);

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->once())->method('get')->willReturn($response);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$service = $this->makeService(tokenSets: [], clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$status = $service->getStatus();
		$this->assertNotNull(actual: $status['lastChecked']);
		$this->assertSame(expected: [], actual: $status['notices']);
	}//end test304OnlyUpdatesCheckedAtAndProducesNoNotices()

	/**
	 * A stored ETag is sent as If-None-Match, and a 304 leaves it in place.
	 *
	 * Proves scenario "Steady state is one cheap request".
	 *
	 * @return void
	 */
	public function testStoredEtagIsSentAsIfNoneMatchAndKeptOn304(): void {
		$this->configStore['upstream_etag'] = '"abc123"';
		$response = $this->createMock(type: IResponse::class);
		$response->method('getStatusCode')->willReturn(304);

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->once())->method('get')->with(
			$this->anything(),
			$this->callback(
				static fn (array $options): bool => ($options['headers']['If-None-Match'] ?? null) === '"abc123"'
			)
		)->willReturn($response);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$service = $this->makeService(tokenSets: [], clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$this->assertSame(expected: '"abc123"', actual: $this->configStore['upstream_etag']);
		$this->assertNotNull(actual: $service->getStatus()['lastChecked']);
	}//end testStoredEtagIsSentAsIfNoneMatchAndKeptOn304()

	/**
	 * (c) 200 with SHA equal to all installed refs ⇒ no notices, and no
	 * second (compare) request is made since nothing is stale.
	 *
	 * @return void
	 */
	public function test200WithUnchangedHeadShaProducesNoNotices(): void {
		$sha = str_repeat('a', 40);

		$response = $this->createMock(type: IResponse::class);
		$response->method('getStatusCode')->willReturn(200);
		$response->method('getBody')->willReturn($sha);
		$response->method('getHeader')->willReturn('"etag-1"');

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->once())->method('get')->willReturn($response);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$tokenSets = [
			['id' => 'utrecht', 'name' => 'Gemeente Utrecht', 'upstreamRef' => $sha, 'upstreamVersion' => '1.2.0'],
		];

		$service = $this->makeService(tokenSets: $tokenSets, clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$this->assertSame(expected: [], actual: $service->getStatus()['notices']);
	}//end test200WithUnchangedHeadShaProducesNoNotices()

	/**
	 * (d) 200 with a new SHA + a successful compare listing
	 * proprietary/utrecht-design-tokens/... ⇒ a notice for utrecht carrying
	 * its recorded upstreamVersion, none for the untouched set.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-upstream-change-produces-a-per-set-notice
	 */
	public function test200WithNewShaAndSuccessfulCompareProducesPerSetNotice(): void {
		$oldSha = str_repeat('a', 40);
		$newSha = str_repeat('b', 40);

		$freshResponse = $this->createMock(type: IResponse::class);
		$freshResponse->method('getStatusCode')->willReturn(200);
		$freshResponse->method('getBody')->willReturn($newSha);
		$freshResponse->method('getHeader')->willReturn('"etag-2"');

		$compareBody = json_encode(
			['files' => [['filename' => 'proprietary/utrecht-design-tokens/src/brand/utrecht/color.tokens.json']]]
		);
		$compareResponse = $this->createMock(type: IResponse::class);
		$compareResponse->method('getStatusCode')->willReturn(200);
		$compareResponse->method('getBody')->willReturn($compareBody);

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->exactly(count: 2))->method('get')->willReturnOnConsecutiveCalls($freshResponse, $compareResponse);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$tokenSets = [
			['id' => 'utrecht', 'name' => 'Gemeente Utrecht', 'upstreamRef' => $oldSha, 'upstreamVersion' => '1.2.0'],
			['id' => 'amsterdam', 'name' => 'Amsterdam', 'upstreamRef' => $oldSha, 'upstreamVersion' => '2.0.0'],
		];

		$service = $this->makeService(tokenSets: $tokenSets, clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$notices = $service->getStatus()['notices'];
		$this->assertCount(expectedCount: 1, haystack: $notices);
		$this->assertSame(expected: 'utrecht', actual: $notices[0]['setId']);
		$this->assertSame(expected: '1.2.0', actual: $notices[0]['upstreamVersion']);
	}//end test200WithNewShaAndSuccessfulCompareProducesPerSetNotice()

	/**
	 * The check only stores notices: any number of runs leave the shipped token files and
	 * the active token set exactly as they were.
	 *
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-job-never-applies-anything
	 *
	 * @return void
	 */
	public function testRunningTheCheckAnyNumberOfTimesChangesNeitherTheTokenFilesNorTheActiveSet(): void {
		$oldSha = str_repeat('a', 40);
		$newSha = str_repeat('b', 40);

		$freshResponse = $this->createMock(type: IResponse::class);
		$freshResponse->method('getStatusCode')->willReturn(200);
		$freshResponse->method('getBody')->willReturn($newSha);
		$freshResponse->method('getHeader')->willReturn('"etag-2"');

		$compareResponse = $this->createMock(type: IResponse::class);
		$compareResponse->method('getStatusCode')->willReturn(200);
		$compareResponse->method('getBody')->willReturn(
			json_encode(['files' => [['filename' => 'proprietary/utrecht-design-tokens/src/brand/utrecht/color.tokens.json']]])
		);

		$client = $this->createMock(type: IClient::class);
		$client->method('get')->willReturnCallback(
			static function (string $url) use ($compareResponse, $freshResponse) {
				if (str_contains(haystack: $url, needle: 'compare') === true) {
					return $compareResponse;
				}

				return $freshResponse;
			}
		);
		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$snapshot = static function (): array {
			$files = [];
			$found = glob(pattern: dirname(path: __DIR__, levels: 3) . '/css/tokens/*.css');
			foreach ($found as $file) {
				$files[basename(path: $file)] = [md5_file(filename: $file), filemtime(filename: $file)];
			}

			return $files;
		};

		$before = $snapshot();
		$this->assertNotEmpty(actual: $before, message: 'the shipped token files must exist for this check to mean anything');
		$this->configStore['token_set'] = 'amsterdam';

		$service = $this->makeService(
			tokenSets: [['id' => 'utrecht', 'name' => 'Gemeente Utrecht', 'upstreamRef' => $oldSha, 'upstreamVersion' => '1.2.0']],
			clientService: $clientService
		);
		$service->setEnabled(enabled: true);
		$service->runCheck();
		$service->runCheck();
		$service->runCheck();

		$this->assertCount(expectedCount: 1, haystack: $service->getStatus()['notices']);
		$this->assertSame(expected: $before, actual: $snapshot());
		$this->assertSame(expected: 'amsterdam', actual: $this->configStore['token_set']);
	}//end testRunningTheCheckAnyNumberOfTimesChangesNeitherTheTokenFilesNorTheActiveSet()

	/**
	 * (e) The compare request fails ⇒ a single generic notice, no exception.
	 *
	 * @return void
	 */
	public function testCompareFailureProducesGenericNoticeWithoutException(): void {
		$newSha = str_repeat('c', 40);

		$freshResponse = $this->createMock(type: IResponse::class);
		$freshResponse->method('getStatusCode')->willReturn(200);
		$freshResponse->method('getBody')->willReturn($newSha);
		$freshResponse->method('getHeader')->willReturn('"etag-3"');

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->exactly(count: 2))->method('get')->willReturnCallback(
			function () use ($freshResponse) {
				static $call = 0;
				$call++;
				if ($call === 1) {
					return $freshResponse;
				}

				throw new \RuntimeException('compare request failed');
			}
		);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$tokenSets = [
			['id' => 'utrecht', 'name' => 'Gemeente Utrecht', 'upstreamRef' => str_repeat('a', 40), 'upstreamVersion' => '1.2.0'],
		];

		$service = $this->makeService(tokenSets: $tokenSets, clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$notices = $service->getStatus()['notices'];
		$this->assertCount(expectedCount: 1, haystack: $notices);
		$this->assertSame(expected: '__generic__', actual: $notices[0]['setId']);
		$this->assertSame(expected: $newSha, actual: $notices[0]['headSha']);
	}//end testCompareFailureProducesGenericNoticeWithoutException()

	/**
	 * (f) The freshness request itself throws (timeout/DNS) ⇒ no exception
	 * escapes, prior notices are preserved untouched, and the failure is
	 * logged.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-unreachable-upstream-is-a-non-event
	 */
	public function testFreshnessRequestThrowLeavesPriorNoticesUntouched(): void {
		$this->configStore['upstream_updates'] = json_encode(
			[
				'utrecht' => [
					'installedRef' => 'old-ref',
					'installedVersion' => '1.0.0',
					'headSha' => 'old-head-sha',
					'upstreamVersion' => '1.0.0',
					'detectedAt' => 111,
				],
			]
		);

		$client = $this->createMock(type: IClient::class);
		$client->method('get')->willThrowException(new \RuntimeException('DNS failure'));

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$logger = $this->createMock(type: LoggerInterface::class);
		$logger->expects($this->atLeastOnce())->method('info');

		$service = $this->makeService(tokenSets: [], clientService: $clientService, logger: $logger);
		$service->setEnabled(enabled: true);

		// Must not throw.
		$service->runCheck();

		$notices = $service->getStatus()['notices'];
		$this->assertCount(expectedCount: 1, haystack: $notices);
		$this->assertSame(expected: 'utrecht', actual: $notices[0]['setId']);
		$this->assertSame(expected: '1.0.0', actual: $notices[0]['upstreamVersion']);
	}//end testFreshnessRequestThrowLeavesPriorNoticesUntouched()

	/**
	 * A malformed 200 body (unparseable head SHA) is discarded without
	 * creating a notice or updating the stored ETag.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-malformed-upstream-response-is-discarded
	 */
	public function testMalformedHeadShaBodyIsDiscarded(): void {
		$response = $this->createMock(type: IResponse::class);
		$response->method('getStatusCode')->willReturn(200);
		$response->method('getBody')->willReturn('<html>not a sha</html>');
		$response->method('getHeader')->willReturn('"should-not-be-stored"');

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->once())->method('get')->willReturn($response);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$service = $this->makeService(tokenSets: [], clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$this->assertSame(expected: [], actual: $service->getStatus()['notices']);
		$this->assertSame(expected: '', actual: ($this->configStore['upstream_etag'] ?? ''));
	}//end testMalformedHeadShaBodyIsDiscarded()

	/**
	 * (g) Sets without upstreamRef, and all custom-* sets, are excluded from
	 * comparison entirely — no notices, and since nothing is stale the
	 * compare request is never made (only the freshness GET runs).
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-upstream-change-produces-a-per-set-notice
	 */
	public function testSetsWithoutUpstreamRefAndCustomSetsAreExcluded(): void {
		$newSha = str_repeat('d', 40);

		$response = $this->createMock(type: IResponse::class);
		$response->method('getStatusCode')->willReturn(200);
		$response->method('getBody')->willReturn($newSha);
		$response->method('getHeader')->willReturn('"etag-4"');

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->once())->method('get')->willReturn($response);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$tokenSets = [
			['id' => 'nextcloud', 'name' => 'Nextcloud'],
			['id' => 'custom-gemeente-voorbeeld', 'name' => 'Custom', 'upstreamRef' => 'zzzz', 'custom' => true],
		];

		$service = $this->makeService(tokenSets: $tokenSets, clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$this->assertSame(expected: [], actual: $service->getStatus()['notices']);
	}//end testSetsWithoutUpstreamRefAndCustomSetsAreExcluded()

	/**
	 * (h) Dismissing a notice at its current version hides it; a later
	 * detection carrying a newer version for the same set re-surfaces it.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-dismissal-is-per-version-and-re-surfaces-on-newer-updates
	 */
	public function testDismissalHidesNoticeUntilNewerVersionDetected(): void {
		$this->configStore['upstream_updates'] = json_encode(
			[
				'utrecht' => [
					'installedRef' => 'old-ref',
					'installedVersion' => '0.9.0',
					'headSha' => 'sha1',
					'upstreamVersion' => '1.0.0',
					'detectedAt' => 1,
				],
			]
		);

		$service = $this->makeService(tokenSets: []);
		$service->dismiss(setId: 'utrecht', versionOrSha: '1.0.0');

		$this->assertSame(expected: [], actual: $service->getStatus()['notices']);

		// A newer detection (different version) re-surfaces regardless of
		// the prior dismissal.
		$this->configStore['upstream_updates'] = json_encode(
			[
				'utrecht' => [
					'installedRef' => 'old-ref',
					'installedVersion' => '0.9.0',
					'headSha' => 'sha2',
					'upstreamVersion' => '1.1.0',
					'detectedAt' => 2,
				],
			]
		);

		$notices = $service->getStatus()['notices'];
		$this->assertCount(expectedCount: 1, haystack: $notices);
		$this->assertSame(expected: '1.1.0', actual: $notices[0]['upstreamVersion']);
	}//end testDismissalHidesNoticeUntilNewerVersionDetected()

	/**
	 * A dismissal map that is not a JSON object is read as empty: the notice shows,
	 * and a new dismissal replaces it.
	 *
	 * @return void
	 */
	public function testACorruptDismissalMapIsReadAsEmpty(): void {
		$this->configStore['upstream_updates'] = json_encode(
			['utrecht' => ['installedRef' => 'old-ref', 'installedVersion' => '0.9.0', 'headSha' => 'sha1', 'upstreamVersion' => '1.0.0', 'detectedAt' => 1]]
		);
		$this->configStore['upstream_freshness_dismissed'] = 'not json';

		$service = $this->makeService(tokenSets: []);
		$this->assertCount(expectedCount: 1, haystack: $service->getStatus()['notices']);

		$service->dismiss(setId: 'utrecht', versionOrSha: '1.0.0');
		$this->assertSame(expected: ['utrecht' => '1.0.0'], actual: json_decode($this->configStore['upstream_freshness_dismissed'], true));
	}//end testACorruptDismissalMapIsReadAsEmpty()

	/**
	 * (i) Never more than two HTTP requests per run, even with several
	 * stale, attributable sets.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-request-cap-holds-even-on-change
	 */
	public function testNeverMoreThanTwoRequestsPerRun(): void {
		$oldSha = str_repeat('e', 40);
		$newSha = str_repeat('f', 40);

		$freshResponse = $this->createMock(type: IResponse::class);
		$freshResponse->method('getStatusCode')->willReturn(200);
		$freshResponse->method('getBody')->willReturn($newSha);
		$freshResponse->method('getHeader')->willReturn('"etag-5"');

		$compareBody = json_encode(
			[
				'files' => [
					['filename' => 'proprietary/utrecht-design-tokens/src/brand/utrecht/color.tokens.json'],
					['filename' => 'proprietary/amsterdam-design-tokens/src/brand/amsterdam/color.tokens.json'],
					['filename' => 'proprietary/denhaag-design-tokens/src/brand/denhaag/color.tokens.json'],
				],
			]
		);
		$compareResponse = $this->createMock(type: IResponse::class);
		$compareResponse->method('getStatusCode')->willReturn(200);
		$compareResponse->method('getBody')->willReturn($compareBody);

		$client = $this->createMock(type: IClient::class);
		$client->expects($this->atMost(allowedInvocations: 2))->method('get')->willReturnOnConsecutiveCalls($freshResponse, $compareResponse);

		$clientService = $this->createMock(type: IClientService::class);
		$clientService->method('newClient')->willReturn($client);

		$tokenSets = [
			['id' => 'utrecht', 'name' => 'Utrecht', 'upstreamRef' => $oldSha, 'upstreamVersion' => '1.0.0'],
			['id' => 'amsterdam', 'name' => 'Amsterdam', 'upstreamRef' => $oldSha, 'upstreamVersion' => '2.0.0'],
			['id' => 'denhaag', 'name' => 'Den Haag', 'upstreamRef' => $oldSha, 'upstreamVersion' => '3.0.0'],
			['id' => 'rotterdam', 'name' => 'Rotterdam', 'upstreamRef' => $oldSha, 'upstreamVersion' => '4.0.0'],
		];

		$service = $this->makeService(tokenSets: $tokenSets, clientService: $clientService);
		$service->setEnabled(enabled: true);
		$service->runCheck();

		$notices = $service->getStatus()['notices'];
		$this->assertCount(expectedCount: 3, haystack: $notices);
	}//end testNeverMoreThanTwoRequestsPerRun()

	/**
	 * The compare request names the base and head; a compare that matches no set, or answers other than 200, stores the generic notice.
	 *
	 * @return void
	 * @spec openspec/specs/upstream-freshness/spec.md#scenario-request-cap-holds-even-on-change
	 */
	public function testACompareThatMatchesNothingOrFailsStoresTheGenericNotice(): void {
		$oldSha = str_repeat('a', 40);
		$newSha = str_repeat('d', 40);
		foreach ([[200, json_encode(['files' => [['filename' => 'proprietary/other-design-tokens/x.json'], ['nope' => 1]]])], [404, '{}'], [200, '{"files":"x"}']] as [$status, $body]) {
			$freshResponse = $this->createMock(type: IResponse::class);
			$freshResponse->method('getStatusCode')->willReturn(200);
			$freshResponse->method('getBody')->willReturn($newSha);
			$freshResponse->method('getHeader')->willReturn('"etag"');
			$compareResponse = $this->createMock(type: IResponse::class);
			$compareResponse->method('getStatusCode')->willReturn($status);
			$compareResponse->method('getBody')->willReturn($body);
			$urls = [];
			$client = $this->createMock(type: IClient::class);
			$client->method('get')->willReturnCallback(
				function (string $url) use (&$urls, $freshResponse, $compareResponse) {
					$urls[] = $url;
					return (count($urls) === 1 ? $freshResponse : $compareResponse);
				}
			);
			$clientService = $this->createMock(type: IClientService::class);
			$clientService->method('newClient')->willReturn($client);
			$this->configStore = [];

			$service = $this->makeService(
				tokenSets: [['id' => 'utrecht', 'name' => 'Utrecht', 'upstreamRef' => $oldSha, 'upstreamVersion' => '1.0.0']],
				clientService: $clientService
			);
			$service->setEnabled(enabled: true);
			$service->runCheck();

			$this->assertStringEndsWith(suffix: '/compare/' . $oldSha . '...' . $newSha, string: $urls[1]);
			$this->assertStringNotContainsString(needle: '/commits/', haystack: $urls[1]);
			$notices = $service->getStatus()['notices'];
			$this->assertSame(expected: ['__generic__'], actual: array_column($notices, 'setId'), message: 'status ' . $status);
		}
	}//end testACompareThatMatchesNothingOrFailsStoresTheGenericNotice()
}//end class
