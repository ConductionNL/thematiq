<?php

/**
 * Unit tests for SettingsController's core-theming sync: the snapshot the
 * dialog reads, the apply, and the reset that shares its endpoint.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\SettingsController;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\AppThemingService;
use OCA\Thematiq\Service\ComplianceReportService;
use OCA\Thematiq\Service\EmailThemingSettings;
use OCA\Thematiq\Service\GroupThemingService;
use OCA\Thematiq\Service\SettingsConfigServices;
use OCA\Thematiq\Service\SettingsReportServices;
use OCA\Thematiq\Service\SettingsTokenSetServices;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenSetPreviewService;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\UpstreamFreshnessService;
use OCA\Theming\ImageManager;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * `POST /settings/theming` carries two operations, because Nextcloud caches
 * the route collection per host for an hour: a brand-new path would 404 on
 * every already-warm instance until that expired. So a reset rides the URL
 * that has existed for releases, selected by `reset=1`.
 *
 * That makes the parameter a dispatch decision, and the cases around it are
 * exactly where a sync can go wrong silently:
 *
 *  - `reset` absent, empty or `"0"` must NOT reset. A theme apply that
 *    silently undid itself would look like a sync that did nothing;
 *  - a reset must forget which images were synced, or the dialog keeps
 *    claiming the previous set's logo is still in place;
 *  - an apply must RECORD which image it put in each slot. Core stores only
 *    THAT a custom image exists, never which file it came from, so without
 *    that record the dialog offered the same unchanged logo on every apply.
 *
 * Validation is asserted on the side effects, not only on the status code: a
 * refused request that had already written half the theme would still answer
 * 400.
 *
 * @spec openspec/specs/theming-sync/spec.md
 * @spec openspec/specs/theming-sync/spec.md
 */
class SettingsControllerThemingSyncTest extends TestCase {

	/**
	 * In-memory appconfig, keyed `<app>|<key>`.
	 *
	 * @var array<string, string>
	 */
	private array $appConfig = [];

	/**
	 * The core image slots that hold an uploaded image.
	 *
	 * @var array<int, string>
	 */
	private array $customImages = [];

	/**
	 * The request mock, reconfigured per test.
	 *
	 * @var IRequest&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $request;

	/**
	 * The theming service mock — every core write lands here.
	 *
	 * @var ThemingService&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $themingService;

	/**
	 * The audit trail mock.
	 *
	 * @var ThemingAuditService&\PHPUnit\Framework\MockObject\MockObject
	 */
	private $auditService;

	/**
	 * Audit entries recorded during a test, as `[action, context]`.
	 *
	 * @var array<int, array{0: string, 1: array<string, mixed>}>
	 */
	private array $audited = [];

	/**
	 * The controller under test.
	 *
	 * @var SettingsController
	 */
	private SettingsController $controller;

	/**
	 * Wire the controller over mocked services and an in-memory appconfig.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->appConfig[$app . '|' . $key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->appConfig[$app . '|' . $key] = (string)$value;
			}
		);
		$config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				unset($this->appConfig[$app . '|' . $key]);
			}
		);

		$imageManager = $this->createMock(type: ImageManager::class);
		$imageManager->method('getImageUrl')->willReturnCallback(
			static fn (string $key): string => '/index.php/apps/theming/image/' . $key
		);
		$imageManager->method('hasImage')->willReturnCallback(
			fn (string $key): bool => in_array(needle: $key, haystack: $this->customImages, strict: true)
		);

		$this->themingService = $this->createMock(type: ThemingService::class);
		$this->themingService->method('getImageManager')->willReturn($imageManager);
		$this->themingService->method('getDefaultColors')->willReturn(
			['primary_color' => '#0082c9', 'background_color' => '#ffffff']
		);

		$this->auditService = $this->createMock(type: ThemingAuditService::class);
		$this->auditService->method('log')->willReturnCallback(
			function (string $action, array $context = []): void {
				$this->audited[] = [$action, $context];
			}
		);

		$this->request = $this->createMock(type: IRequest::class);

		$this->controller = new SettingsController(
			appName: 'thematiq',
			request: $this->request,
			settings: new SettingsConfigServices(
				config: $config,
				auditService: $this->auditService,
				appThemingService: $this->createMock(type: AppThemingService::class),
				groupThemingService: $this->createMock(type: GroupThemingService::class)
			),
			tokenSets: new SettingsTokenSetServices(
				tokenSetService: $this->createMock(type: TokenSetService::class),
				previewService: $this->createMock(type: TokenSetPreviewService::class),
				activeTokenSet: $this->createMock(type: ActiveTokenSetService::class),
				themingService: $this->themingService
			),
			reports: new SettingsReportServices(
				complianceService: $this->createMock(type: ComplianceReportService::class),
				emailTheming: $this->createMock(type: EmailThemingSettings::class),
				freshnessService: $this->createMock(type: UpstreamFreshnessService::class)
			)
		);
	}//end setUp()

	/**
	 * Point the request at one set of POST parameters.
	 *
	 * @param array<string, mixed> $params The request parameters.
	 *
	 * @return void
	 */
	private function withParams(array $params): void {
		$this->request->method('getParams')->willReturn($params);
	}//end withParams()

	/**
	 * The actions recorded on the audit trail.
	 *
	 * @return array<int, string> The recorded actions.
	 */
	private function auditedActions(): array {
		return array_column($this->audited, 0);
	}//end auditedActions()

	/**
	 * The snapshot carries what core currently holds, what a reset would land
	 * on, and which file the sync last put in each image slot — the last of
	 * those being the only way the dialog can tell "already in place" from
	 * "this set has a logo".
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-values-built-from-buildthemingsnapshot
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-retrieve-current-theming-values
	 * @spec openspec/specs/theming-sync/spec.md#scenario-retrieve-theming-values
	 */
	public function testThemingValuesCarryCurrentDefaultAndSyncedState(): void {
		$this->appConfig['theming|primary_color'] = '#154273';
		$this->appConfig['thematiq|synced_logo'] = 'img/logos/rijkshuisstijl.svg';

		$data = $this->controller->getThemingValues()->getData();

		$this->assertSame(expected: '#154273', actual: $data['primary_color']);
		$this->assertSame(expected: '#0082c9', actual: $data['default_primary_color']);
		$this->assertSame(expected: '#ffffff', actual: $data['default_background_color']);
		$this->assertSame(expected: 'img/logos/rijkshuisstijl.svg', actual: $data['synced_logo']);
		$this->assertSame(expected: '', actual: $data['synced_background']);
		$this->assertFalse(condition: $data['has_custom_logo']);
		$this->assertStringContainsString(needle: 'logo', haystack: $data['logo_url']);
	}//end testThemingValuesCarryCurrentDefaultAndSyncedState()

	/**
	 * Scenario: No custom theming configured. Nothing set in core reads as empty strings and false flags.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-no-custom-theming-configured
	 *
	 * @return void
	 */
	public function testNoCustomThemingReadsAsEmptyValuesAndFalseFlags(): void {
		$data = $this->controller->getThemingValues()->getData();

		$this->assertSame(expected: '', actual: $data['primary_color']);
		$this->assertSame(expected: '', actual: $data['background_color']);
		$this->assertFalse(condition: $data['has_custom_logo']);
		$this->assertFalse(condition: $data['has_custom_background']);
	}//end testNoCustomThemingReadsAsEmptyValuesAndFalseFlags()

	/**
	 * Scenario: Custom theming previously configured. A set colour and an uploaded logo are reported as they are.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-custom-theming-previously-configured
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-values-built-from-buildthemingsnapshot
	 *
	 * @return void
	 */
	public function testPreviouslyConfiguredThemingIsReportedAsItIs(): void {
		$this->appConfig['theming|primary_color'] = '#004699';
		$this->customImages = ['logo'];

		$data = $this->controller->getThemingValues()->getData();

		$this->assertSame(expected: '#004699', actual: $data['primary_color']);
		$this->assertTrue(condition: $data['has_custom_logo']);
		$this->assertFalse(condition: $data['has_custom_background']);
		$this->assertSame(expected: '/index.php/apps/theming/image/logo', actual: $data['logo_url']);
	}//end testPreviouslyConfiguredThemingIsReportedAsItIs()

	/**
	 * A malformed colour is refused with the validator's own message, and
	 * nothing is written — not the colours, not the images, not the counter.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-failed-validation-prevents-all-changes
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-invalid-hex-color-rejected
	 * @spec openspec/specs/theming-sync/spec.md#scenario-color-validation-failure-stops-all-processing
	 */
	public function testAnInvalidColourIsRefusedBeforeAnythingIsApplied(): void {
		$this->withParams(params: ['primary_color' => 'not-a-colour']);
		$this->themingService->method('validateColors')->willReturn('Invalid hex color for primary_color: not-a-colour');
		$this->themingService->expects($this->never())->method('applyColors');
		$this->themingService->expects($this->never())->method('applyImages');

		$response = $this->controller->updateThemingValues();

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: 'Invalid hex color for primary_color: not-a-colour', actual: $response->getData()['error']);
		$this->assertArrayNotHasKey(key: 'thematiq|theming_syncs_total', array: $this->appConfig);
		$this->assertSame(expected: [], actual: $this->auditedActions());
	}//end testAnInvalidColourIsRefusedBeforeAnythingIsApplied()

	/**
	 * An image path that fails validation is refused the same way. The colour
	 * check has already passed at this point, so this is the case where a
	 * half-applied theme would be easiest to ship by accident.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-colors-validated-before-images
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-path-traversal-rejected
	 * @spec openspec/specs/theming-sync/spec.md#scenario-image-validation-failure-stops-image-processing
	 */
	public function testAnInvalidImagePathIsRefusedBeforeAnythingIsApplied(): void {
		$this->withParams(params: ['logo' => '../../etc/passwd']);
		$this->themingService->method('validateColors')->willReturn(null);
		$this->themingService->method('validateImagePaths')->willReturn('Invalid image path for logo: path traversal not allowed');
		$this->themingService->expects($this->never())->method('applyColors');
		$this->themingService->expects($this->never())->method('applyImages');

		$response = $this->controller->updateThemingValues();

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertStringContainsString(needle: 'path traversal', haystack: $response->getData()['error']);
		$this->assertSame(expected: [], actual: $this->auditedActions());
	}//end testAnInvalidImagePathIsRefusedBeforeAnythingIsApplied()

	/**
	 * A successful apply reports what it changed, RECORDS which file went
	 * into each image slot, counts the sync, and audits it with the state it
	 * replaced.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-successful-theming-update
	 */
	public function testASuccessfulApplyRecordsTheSyncedImageAndCountsIt(): void {
		$this->withParams(params: ['primary_color' => '#154273', 'logo' => 'img/logos/rijkshuisstijl.svg']);
		$this->themingService->method('validateColors')->willReturn(null);
		$this->themingService->method('validateImagePaths')->willReturn(null);
		$this->themingService->method('applyColors')->willReturn(['primary_color']);
		$this->themingService->method('applyImages')->willReturn(['logo']);

		$response = $this->controller->updateThemingValues();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'ok', actual: $response->getData()['status']);
		$this->assertSame(expected: ['primary_color', 'logo'], actual: $response->getData()['updated']);

		$this->assertSame(expected: 'img/logos/rijkshuisstijl.svg', actual: $this->appConfig['thematiq|synced_logo']);
		$this->assertSame(expected: '1', actual: $this->appConfig['thematiq|theming_syncs_total']);
		$this->assertSame(expected: ['theming_sync_applied'], actual: $this->auditedActions());
		$this->assertArrayHasKey(key: 'old', array: $this->audited[0][1]);
	}//end testASuccessfulApplyRecordsTheSyncedImageAndCountsIt()

	/**
	 * A request with no parameters passes validation, applies nothing, never resets
	 * and answers ok with nothing updated.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-empty-request-applies-nothing
	 *
	 * @return void
	 */
	public function testAnEmptyRequestAppliesNothing(): void {
		$this->withParams(params: []);
		$this->themingService->expects($this->once())->method('validateColors')->with([])->willReturn(null);
		$this->themingService->expects($this->once())->method('validateImagePaths')->with([])->willReturn(null);
		$this->themingService->method('applyColors')->willReturn([]);
		$this->themingService->method('applyImages')->willReturn([]);
		$this->themingService->expects($this->never())->method('resetToDefaults');

		$response = $this->controller->updateThemingValues();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['status' => 'ok', 'updated' => []], actual: $response->getData());
	}//end testAnEmptyRequestAppliesNothing()

	/**
	 * The audit entry's `old` and `new` are both SNAPSHOTS, so the trail can
	 * say what a sync changed.
	 *
	 * `new` used to be the list of field names that were written, while `old`
	 * was a keyed snapshot. ThemingAuditService diffs the two to fill the
	 * entry's `changed` list, and diffing a map's keys against a list's
	 * indices named every snapshot field on every sync plus the integers 0, 1
	 * and 2 — so the field a reader relies on to see what happened carried
	 * nothing but noise. The response still carries the list; the audit entry
	 * carries before and after.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-append-only-audit-entries
	 *
	 * @return void
	 */
	public function testTheSyncAuditEntryComparesTwoSnapshots(): void {
		$this->withParams(params: ['primary_color' => '#154273']);
		$this->themingService->method('validateColors')->willReturn(null);
		$this->themingService->method('validateImagePaths')->willReturn(null);
		$this->themingService->method('applyColors')->willReturn(['primary_color']);
		$this->themingService->method('applyImages')->willReturn([]);

		$this->controller->updateThemingValues();

		$context = $this->audited[0][1];

		$this->assertArrayHasKey(key: 'old', array: $context);
		$this->assertArrayHasKey(key: 'new', array: $context);

		// Both sides carry the snapshot's own keys, and neither is a list.
		$this->assertArrayHasKey(key: 'primary_color', array: $context['old']);
		$this->assertArrayHasKey(key: 'primary_color', array: $context['new']);
		$this->assertSame(expected: array_keys($context['old']), actual: array_keys($context['new']));
		$this->assertNotSame(
			expected: array_keys($context['new']),
			actual: range(0, (count($context['new']) - 1)),
			message: '`new` must be a snapshot, not a list of written field names.'
		);
	}//end testTheSyncAuditEntryComparesTwoSnapshots()

	/**
	 * The sync counter accumulates rather than being re-set to one; it is the
	 * value `MetricsController` exposes as `nldesign_theming_syncs_total`.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	public function testTheSyncCounterAccumulates(): void {
		$this->appConfig['thematiq|theming_syncs_total'] = '7';
		$this->withParams(params: ['primary_color' => '#154273']);
		$this->themingService->method('validateColors')->willReturn(null);
		$this->themingService->method('validateImagePaths')->willReturn(null);
		$this->themingService->method('applyColors')->willReturn(['primary_color']);
		$this->themingService->method('applyImages')->willReturn([]);

		$this->controller->updateThemingValues();

		$this->assertSame(expected: '8', actual: $this->appConfig['thematiq|theming_syncs_total']);
	}//end testTheSyncCounterAccumulates()

	/**
	 * `reset=1` undoes everything the sync can write and forgets which images
	 * were synced — stock Nextcloud is the ABSENCE of a synced theme, not a
	 * set of values to write.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync/spec.md#scenario-reset-undoes-a-synced-logo
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-a-reset-forgets-what-was-synced
	 */
	public function testResetUndoesTheSyncAndForgetsTheSyncedImages(): void {
		$this->appConfig['thematiq|synced_logo'] = 'img/logos/rijkshuisstijl.svg';
		$this->appConfig['thematiq|synced_background'] = 'img/backgrounds/rijk.jpg';

		$this->withParams(params: ['reset' => '1']);
		$this->themingService->expects($this->once())
			->method('resetToDefaults')
			->willReturn(ThemingService::RESETTABLE);
		$this->themingService->expects($this->never())->method('applyColors');
		$this->themingService->expects($this->never())->method('applyImages');

		$response = $this->controller->updateThemingValues();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'ok', actual: $response->getData()['status']);
		$this->assertSame(expected: ThemingService::RESETTABLE, actual: $response->getData()['reset']);

		$this->assertArrayNotHasKey(key: 'thematiq|synced_logo', array: $this->appConfig);
		$this->assertArrayNotHasKey(key: 'thematiq|synced_background', array: $this->appConfig);
		$this->assertSame(expected: ['theming_sync_reset'], actual: $this->auditedActions());
	}//end testResetUndoesTheSyncAndForgetsTheSyncedImages()

	/**
	 * A reset is not counted as a sync: the counter measures themes pushed
	 * into core, and a reset pushes none.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	public function testResetDoesNotCountAsASync(): void {
		$this->withParams(params: ['reset' => '1']);
		$this->themingService->method('resetToDefaults')->willReturn(ThemingService::RESETTABLE);

		$this->controller->updateThemingValues();

		$this->assertArrayNotHasKey(key: 'thematiq|theming_syncs_total', array: $this->appConfig);
	}//end testResetDoesNotCountAsASync()

	/**
	 * An absent, empty or `"0"` reset parameter is an ordinary apply. A theme
	 * apply that silently undid itself would read as a sync that did nothing,
	 * which is the hardest kind of failure to attribute.
	 *
	 * @param array<string, mixed> $params The request parameters.
	 *
	 * @spec openspec/specs/theming-sync/spec.md
	 *
	 * @return void
	 */
	#[DataProvider('notAResetProvider')]
	public function testOnlyATruthyResetParameterResets(array $params): void {
		$this->withParams(params: $params);
		$this->themingService->method('validateColors')->willReturn(null);
		$this->themingService->method('validateImagePaths')->willReturn(null);
		$this->themingService->method('applyColors')->willReturn(['primary_color']);
		$this->themingService->method('applyImages')->willReturn([]);
		$this->themingService->expects($this->never())->method('resetToDefaults');

		$response = $this->controller->updateThemingValues();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertArrayHasKey(key: 'updated', array: $response->getData());
		$this->assertArrayNotHasKey(key: 'reset', array: $response->getData());
		$this->assertSame(expected: ['theming_sync_applied'], actual: $this->auditedActions());
	}//end testOnlyATruthyResetParameterResets()

	/**
	 * Parameter sets that must NOT be read as a reset.
	 *
	 * @return array<string, array{0: array<string, mixed>}>
	 */
	public static function notAResetProvider(): array {
		return [
			'no reset key' => [['primary_color' => '#154273']],
			'empty string' => [['primary_color' => '#154273', 'reset' => '']],
			'string zero' => [['primary_color' => '#154273', 'reset' => '0']],
		];
	}//end notAResetProvider()
}//end class
